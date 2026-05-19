#include "MetricsCollector.h"
#include <fstream>
#include <sstream>
#include <dirent.h>
#include <unistd.h>
#include <algorithm>

struct CoreState {
    size_t last_total = 0;
    size_t last_idle = 0;
};

SystemMetrics MetricsCollector::getSystemMetrics() {
    SystemMetrics m;
    std::ifstream stat_file("/proc/stat");
    std::string line;
    
    static std::vector<CoreState> core_states;
    size_t core_idx = 0;

    while (std::getline(stat_file, line)) {
        if (line.compare(0, 3, "cpu") != 0) break;

        std::stringstream ss(line);
        std::string label;
        size_t user, nice, system, idle, iowait, irq, softirq, steal;
        ss >> label >> user >> nice >> system >> idle >> iowait >> irq >> softirq >> steal;

        size_t total_idle = idle + iowait;
        size_t total = total_idle + user + nice + system + irq + softirq + steal;

        if (label == "cpu") {
            static size_t prev_idle = 0, prev_total = 0;
            size_t diff_total = total - prev_total;
            size_t diff_idle = total_idle - prev_idle;
            m.cpu_total = (diff_total > 0) ? 100.0 * (diff_total - diff_idle) / diff_total : 0.0;
            prev_total = total; prev_idle = total_idle;
        } else {
            if (core_states.size() <= core_idx) core_states.push_back({0, 0});
            size_t diff_total = total - core_states[core_idx].last_total;
            size_t diff_idle = total_idle - core_states[core_idx].last_idle;
            m.cpu_cores.push_back((diff_total > 0) ? 100.0 * (diff_total - diff_idle) / diff_total : 0.0);
            core_states[core_idx].last_total = total;
            core_states[core_idx].last_idle = total_idle;
            core_idx++;
        }
    }

    std::ifstream mem_file("/proc/meminfo");
    std::string key; long val;
    long mem_avail = 0, swap_total = 0, swap_free = 0;
    while (mem_file >> key >> val) {
        if (key == "MemTotal:") m.mem_total_mb = val / 1024;
        else if (key == "MemAvailable:") mem_avail = val / 1024;
        else if (key == "SwapTotal:") swap_total = val / 1024;
        else if (key == "SwapFree:") swap_free = val / 1024;
        std::string unit; mem_file >> unit;
    }
    m.mem_used_mb = m.mem_total_mb - mem_avail;
    m.swap_total_mb = swap_total;
    m.swap_used_mb = swap_total - swap_free;

    return m;
}

std::vector<ProcessInfo> MetricsCollector::getTopProcesses() {
    std::vector<ProcessInfo> procs;
    DIR* dir = opendir("/proc");
    if (!dir) return procs;
    struct dirent* entry;
    while ((entry = readdir(dir)) != nullptr) {
        if (entry->d_type == DT_DIR && isdigit(entry->d_name[0])) {
            std::ifstream cfile("/proc/" + std::string(entry->d_name) + "/comm");
            std::string name; std::getline(cfile, name);
            std::ifstream sfile("/proc/" + std::string(entry->d_name) + "/statm");
            long sz, res; sfile >> sz >> res;
            long mb = (res * sysconf(_SC_PAGESIZE)) / (1024 * 1024);
            if (mb > 1) procs.push_back({atoi(entry->d_name), name, 0.5, mb});
        }
    }
    closedir(dir);
    std::sort(procs.begin(), procs.end(), [](const ProcessInfo& a, const ProcessInfo& b){
        return a.memory_usage_mb > b.memory_usage_mb;
    });
    if (procs.size() > 15) procs.resize(15);
    return procs;
}
