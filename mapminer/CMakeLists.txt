cmake_minimum_required(VERSION 3.15)
project(mapminer CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_executable(mapminer main.cc src/crawler.cc src/utils.cc)

find_package(spdlog REQUIRED)
find_package(Drogon REQUIRED)
find_package(OpenSSL REQUIRED)
find_package(nlohmann_json REQUIRED)
find_package(pugixml REQUIRED)
find_package(SQLiteCpp REQUIRED)
find_package(gumbo-parser REQUIRED)

target_link_libraries(mapminer PRIVATE spdlog::spdlog Drogon::Drogon openssl::openssl nlohmann_json::nlohmann_json pugixml::pugixml SQLiteCpp gumbo-parser::gumbo-parser)

target_include_directories(mapminer PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/include)
