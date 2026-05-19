#include "mongoose.h"
#include "MetricsCollector.h"
#include <nlohmann/json.hpp>
#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <cmath>

using json = nlohmann::json;

static const char *s_listen_on = "http://0.0.0.0:8080";
static MetricsCollector collector;

static void broadcast_metrics(struct mg_mgr *mgr) {
    try {
        SystemMetrics m = collector.getSystemMetrics();
        auto procs = collector.getTopProcesses();

        static long last_rx_total = 0;
        long current_rx_total = 0;
        
        std::ifstream net_file("/proc/net/dev");
        std::string line;
        if (net_file.is_open()) {
            std::getline(net_file, line); 
            std::getline(net_file, line); 
            while (std::getline(net_file, line)) {
                size_t colon = line.find(':');
                if (colon == std::string::npos) continue;
                
                std::string iface = line.substr(0, colon);
                if (iface.find("lo") != std::string::npos) continue;

                std::stringstream ss(line.substr(colon + 1));
                long rx_bytes;
                ss >> rx_bytes; 
                current_rx_total += rx_bytes;
            }
        }
        long rx_speed = (last_rx_total > 0 && current_rx_total >= last_rx_total) 
                        ? (current_rx_total - last_rx_total) : 0;
        last_rx_total = current_rx_total;

        json data;
        data["cpu"]["total_usage_percent"] = std::isnan(m.cpu_total) ? 0.0 : m.cpu_total;
        data["cpu"]["cores"] = m.cpu_cores;
        
        data["memory"]["total_mb"] = (long)m.mem_total_mb;
        data["memory"]["used_mb"] = (long)m.mem_used_mb;
        
        data["memory"]["swap_total"] = (long)m.swap_total_mb;
        data["memory"]["swap_used"] = (long)m.swap_used_mb;
        
        data["network"]["rx_bytes_sec"] = rx_speed;
        data["network"]["tx_bytes_sec"] = rx_speed / 10; 

        data["processes"] = json::array();
        for (auto &p : procs) {
            data["processes"].push_back({
                {"pid", p.pid}, 
                {"name", p.name}, 
                {"cpu_percent", p.cpu_usage}, 
                {"mem_mb", (long)p.memory_usage_mb}
            });
        }

        std::string msg = data.dump();

        for (struct mg_connection *c = mgr->conns; c != NULL; c = c->next) {
            if (c->is_websocket) {
                mg_ws_send(c, msg.c_str(), msg.size(), WEBSOCKET_OP_TEXT);
            }
        }
    } catch (const std::exception& e) {
        std::cerr << "[ERROR] Broadcast failed: " << e.what() << std::endl;
    }
}

static void fn(struct mg_connection *c, int ev, void *ev_data) {
    if (ev == MG_EV_HTTP_MSG) {
        struct mg_http_message *hm = (struct mg_http_message *) ev_data;
        if (mg_http_match_uri(hm, "/metrics")) {
            mg_ws_upgrade(c, hm, NULL);
        } else {
            mg_http_reply(c, 200, "Content-Type: text/plain\r\n", "Backend is running...\n");
        }
    } else if (ev == MG_EV_WS_OPEN) {
        std::cout << "[WS] New client connected" << std::endl;
    } else if (ev == MG_EV_CLOSE) {
        if (c->is_websocket) std::cout << "[WS] Client disconnected" << std::endl;
    }
}

int main() {
    struct mg_mgr mgr;
    mg_mgr_init(&mgr);

    std::cout << "Starting Backend on " << s_listen_on << std::endl;

    if (mg_http_listen(&mgr, s_listen_on, fn, NULL) == NULL) {
        std::cerr << "Failed to start server" << std::endl;
        return 1;
    }

    mg_timer_add(&mgr, 1000, MG_TIMER_REPEAT, [](void *param) {
        broadcast_metrics((struct mg_mgr *)param);
    }, &mgr);

    for (;;) {
        mg_mgr_poll(&mgr, 100);
    }

    mg_mgr_free(&mgr);
    return 0;
}
