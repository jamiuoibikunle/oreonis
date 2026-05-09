from conan import ConanFile
from conan.tools.cmake import cmake_layout


class MapMinerRecipe(ConanFile):
    settings = "os", "compiler", "build_type", "arch"
    generators = "CMakeDeps", "CMakeToolchain"

    def requirements(self):
        self.requires("spdlog/1.17.0")
        self.requires("drogon/1.9.12", options={"with_sqlite": True})
        self.requires("openssl/3.6.2")
        self.requires("nlohmann_json/3.12.0")
        self.requires("pugixml/1.15")
        self.requires("sqlitecpp/3.3.3")
        self.requires("lexbor/2.6.0")

    def configure(self):
        self.options["sqlite3"].enable_fts5 = True

    def layout(self):
        cmake_layout(self)
