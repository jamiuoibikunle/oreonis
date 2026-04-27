#pragma once

#include <fmt/format.h>

#include <cstdlib>
#include <stdexcept>
#include <string>

inline std::string env(const char *name) {
    if (auto *val = std::getenv(name)) return val;
    throw std::runtime_error(fmt::format("Missing env var: {}", name));
}

inline std::string env(const char *name, std::string fallback) {
    if (auto *val = std::getenv(name)) return val;
    return fallback;
}
