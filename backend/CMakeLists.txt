cmake_minimum_required(VERSION 3.22)
project(sys_monitor_backend)

set(CMAKE_CXX_STANDARD 17)

include(FetchContent)

FetchContent_Declare(
  mongoose
  URL https://github.com/cesanta/mongoose/archive/refs/tags/7.13.tar.gz
)
FetchContent_MakeAvailable(mongoose)

FetchContent_Declare(
  json
  URL https://github.com/nlohmann/json/releases/download/v3.11.2/json.tar.xz
)
FetchContent_MakeAvailable(json)

add_executable(sys_monitor_server 
    src/main.cpp 
    src/MetricsCollector.cpp
    ${mongoose_SOURCE_DIR}/mongoose.c  
)

target_include_directories(sys_monitor_server PRIVATE 
    src 
    ${mongoose_SOURCE_DIR}
)

find_package(Threads REQUIRED)
target_link_libraries(sys_monitor_server PRIVATE 
    Threads::Threads 
    nlohmann_json::nlohmann_json
)
