install:
	conan install . --build=missing -s compiler.cppstd=20

preset:
	cmake --preset conan-release
	cmake --build --preset conan-release

run:
	export $$(grep -v '^#' .env | xargs) && ./build/Release/mapminer ./config/database.json

dev:
	find . -name '*.cc' -o -name '*.h' | entr -r sh -c "make preset && make run"
