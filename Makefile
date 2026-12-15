.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara728 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara728 demo

grafico:
	./bin/ara728 grafico assets/grafico.svg

serve:
	./bin/ara728 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara728 grafico /tmp/ara728-grafico-check.svg
	diff assets/grafico.svg /tmp/ara728-grafico-check.svg
	./bin/ara728 exemplo > /tmp/ara728-exemplo-check.csv
	diff exemplo/fatura.csv /tmp/ara728-exemplo-check.csv
	./bin/ara728 demo > /dev/null

clean:
	rm -rf node_modules dist
