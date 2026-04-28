#include <fmt/format.h>
#include <spdlog/spdlog.h>
#include <utils.h>

#include <ranges>
#include <string_view>

std::pair<std::string, std::string> Utils::parseLink(std::string href) {
    std::string key;
    std::string value;

    auto index = 0;
    for (auto word : href | std::views::split('/')) {
        if (index == 2) key = fmt::format("https://{}", std::string_view(word));
        if (index > 2) value += fmt::format("/{}", std::string_view(word));

        index++;
    };

    return std::make_pair(key, value);
}

void Utils::getDomain(std::string &url) {
    auto first = url.find("https://");
    if (first != std::string::npos) {
        url.replace(first, first + 8, "");
    }

    auto second = url.find("www.");
    if (second != std::string::npos) {
        url.replace(second, second + 4, "");
    }

    auto third = url.find("/");
    if (third != std::string::npos) {
        url.replace(third, third + url.size(), "");
    }
}
