#pragma once
#include <vector>
#include <string>

struct ProcessInfo {
    int pid;
    std::string name;
    double cpu_usage;
    long memory_usage_mb;
};

struct SystemMetrics {
    double cpu_total;
    std::vector<double> cpu_cores;
    long mem_total_mb;
    long mem_used_mb;
    long swap_total_mb; 
    long swap_used_mb;  
};

class MetricsCollector {
public:
    SystemMetrics getSystemMetrics();
    std::vector<ProcessInfo> getTopProcesses();
};
