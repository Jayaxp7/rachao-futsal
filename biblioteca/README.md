# Biblioteca de sprites

Pacotes pixel art da Kenney (www.kenney.nl), licença CC0 (uso livre, inclusive comercial).
Cada pasta tem:
- `tilemap*.png` — a folha de sprites (sem espaçamento entre tiles)
- `_catalogo_*.png` — a mesma folha ampliada 4x com o número de cada tile
- `info.json` — tamanho do tile, colunas e linhas de cada folha
- `Preview.png` e `License.txt` originais

Tile número N fica em: x = (N % cols) * tile, y = floor(N / cols) * tile.

Pra adicionar um pacote novo: `python3 _add_pack.py <pasta_do_zip_extraido> biblioteca`
