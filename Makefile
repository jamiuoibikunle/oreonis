install:
	conan install . --build=missing -s compiler.cppstd=20

preset:
	cmake --preset conan-release
	cmake --build --preset conan-release

run-phoenix:
	export $$(grep -v '^#' .env | xargs) && ./build/Release/services/phoenix/phoenix ./services/phoenix/config/client.json

dev-phoenix:
	find . -name '*.cc' -o -name '*.h' | entr -r sh -c "make preset && make run-phoenix"
