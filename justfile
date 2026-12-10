# personal-site renderer
# https://marcusgrant.se

default: build

# Build the static site.
build:
    npx @11ty/eleventy

# Run the dev server with live reload.
serve:
    npx @11ty/eleventy --serve

# Lint the repository.
lint:
    npx eslint .

# Run the test suite.
test:
    node --test 'test/**/*.test.js'

# Remove build output and the Eleventy cache.
clean:
    rm -rf _site/ .cache/

# Run all verification: lint, then tests.
check:
    just lint
    just test
