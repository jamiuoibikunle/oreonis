add_executable(phoenix main.cc src/crawler.cc src/utils.cc)

find_package(spdlog REQUIRED)
find_package(Drogon REQUIRED)
find_package(OpenSSL REQUIRED)
find_package(nlohmann_json REQUIRED)
find_package(pugixml REQUIRED)
find_package(SQLiteCpp REQUIRED)

target_link_libraries(phoenix PRIVATE spdlog::spdlog Drogon::Drogon openssl::openssl nlohmann_json::nlohmann_json pugixml::pugixml SQLiteCpp)

target_include_directories(phoenix PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/include)
