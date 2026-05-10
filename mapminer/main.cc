#include <SQLiteCpp/Database.h>
#include <SQLiteCpp/SQLiteCpp.h>
#include <drogon/HttpAppFramework.h>
#include <drogon/HttpClient.h>
#include <drogon/HttpResponse.h>
#include <drogon/HttpTypes.h>
#include <drogon/drogon.h>
#include <drogon/orm/DbClient.h>
#include <drogon/orm/DbConfig.h>
#include <drogon/utils/coroutine.h>
#include <spdlog/spdlog.h>
#include <sqlite3.h>

#include <exception>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <memory>
#include <ranges>
#include <sstream>
#include <stdexcept>
#include <string_view>
#include <vector>

#include "crawler.h"
#include "global.h"
#include "repository.h"

struct Migration {
    int version;
    std::string sql;
};

drogon::Task<> migrate_db(std::shared_ptr<drogon::orm::DbClient> &db) {
    try {
        co_await db->execSqlCoro(repo::create::schema_version);

        std::vector<std::filesystem::directory_entry> entries;

        std::sort(entries.begin(), entries.end());

        for (const auto &entry : std::filesystem::directory_iterator("./migrations")) {
            entries.push_back(entry);
        }

        std::sort(entries.begin(), entries.end());

        auto current_version = co_await db->execSqlCoro(repo::select::schema_version);

        for (const auto &entry : entries) {
            auto filename = entry.path().stem().string();

            if (entry.path().extension() != ".sql" || current_version[0][0].as<int>() >= std::stoi(filename)) {
                continue;
            }

            std::ostringstream buf;
            buf << std::ifstream(entry.path()).rdbuf();
            auto content = buf.str();

            std::string statement;
            for (char c : content) {
                statement += c;

                if (sqlite3_complete(statement.c_str())) {
                    try {
                        co_await db->execSqlCoro(statement);
                    } catch (std::exception &e) {
                        throw std::runtime_error(e.what());
                    }

                    statement.clear();
                }
            }

            co_await db->execSqlCoro(repo::insert::schema_version, std::stoi(filename), true, filename);
        }

        current_version = co_await db->execSqlCoro(repo::select::schema_version);
        spdlog::info("Successfully migrated DB to version {}", current_version[0][0].as<int>());
    } catch (std::exception &e) {
        spdlog::error("Migration error: {}", e.what());
    }
}

int main(int argc, char *argv[]) {
    spdlog::set_level(spdlog::level::debug);

    spdlog::debug("Starting mapminer");

    const std::string configPath = argc > 1 ? argv[1] : "./client.json";
    spdlog::debug("Loading Drogon config from {}", configPath);
    drogon::app().loadConfigFile(configPath);

    Crawler crawler;

    auto loop = drogon::app().getLoop();

    loop->runOnQuit([] { shutdown_requested.store(true); });
    loop->queueInLoop([&] {
        drogon::async_run([&]() -> drogon::Task<> {
            auto db = drogon::app().getDbClient();

            co_await db->execSqlCoro("PRAGMA journal_mode=WAL");
            co_await db->execSqlCoro("PRAGMA busy_timeout=5000");

            co_await migrate_db(db);
            co_await crawler.run();

            drogon::app().quit();
        });
    });

    drogon::app().run();

    return 0;
}
