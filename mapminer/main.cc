#include <SQLiteCpp/Database.h>
#include <SQLiteCpp/SQLiteCpp.h>
#include <drogon/HttpAppFramework.h>
#include <drogon/HttpClient.h>
#include <drogon/HttpResponse.h>
#include <drogon/HttpTypes.h>
#include <drogon/drogon.h>
#include <drogon/orm/DbConfig.h>
#include <drogon/utils/coroutine.h>
#include <spdlog/spdlog.h>

#include "crawler.h"

int main(int argc, char *argv[]) {
    spdlog::set_level(spdlog::level::debug);

    const std::string configPath = argc > 1 ? argv[1] : "./client.json";

    spdlog::debug("Loading Drogon config from {}", configPath);
    drogon::app().loadConfigFile(configPath);

    Crawler crawler;

    auto loop = drogon::app().getLoop();
    loop->queueInLoop([&] {
        drogon::async_run([&]() -> drogon::Task<> {
            auto db = drogon::app().getDbClient();

            co_await db->execSqlCoro("PRAGMA journal_mode=WAL");
            co_await db->execSqlCoro("PRAGMA busy_timeout=5000");

            co_return co_await crawler.run();
        });
    });

    drogon::app().run();

    return 0;
}
