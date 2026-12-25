# personal-site renderer
# https://marcusgrant.se

default: build

# Activate the tracked git hooks in this clone.
setup:
    git config --local core.hooksPath script/hook

# Build the static site.
build:
    npx @11ty/eleventy

# Run the dev server with live reload, on port 8080 by default.
serve port="8080":
    npx @11ty/eleventy --serve --port={{port}}

# Lint the repository.
lint:
    npx eslint .

# Check the types of every JavaScript file.
typecheck:
    npx tsc -p jsconfig.json --noEmit

# Run the test suite.
test:
    node --test 'test/**/*.test.js'

# Store a release of Pico CSS in vendor/pico. Needs network access.
vendor-pico version:
    node script/vendor-pico.js '{{version}}'

# Remove build output and the Eleventy cache.
clean:
    rm -rf _site/ .cache/

# Run all verification: lint, then types, then tests.
check:
    just lint
    just typecheck
    just test
