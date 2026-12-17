# Geo interno — Nominatim + OSRM próprios (SEC-06 / LGPD art. 33)

Para não enviar endereços de viagem a servidores públicos no exterior, hospede
o geocoder (Nominatim) e o roteador (OSRM) internamente. O código já suporta —
basta apontar `NOMINATIM_URL` / `OSRM_URL`.

Arquivo de apoio: `docker-compose.geo.yml`.

---

## 1. Extrato de dados

O exemplo usa a região **Norte** do Brasil; troque pelo extrato da sua região (sudeste, sul, nordeste...). Baixe do Geofabrik:

```bash
mkdir -p docker/osrm-data
cd docker/osrm-data
curl -O https://download.geofabrik.de/south-america/brazil/norte-latest.osm.pbf
```

(O Nominatim baixa o PBF sozinho via `PBF_URL` na 1ª subida.)

---

## 2. OSRM — pré-processar (uma vez)

O OSRM precisa dos dados processados antes de servir rotas:

```bash
cd docker/osrm-data
docker run --rm -v "$PWD:/data" osrm/osrm-backend osrm-extract   -p /opt/car.lua /data/norte-latest.osm.pbf
docker run --rm -v "$PWD:/data" osrm/osrm-backend osrm-partition  /data/norte-latest.osrm
docker run --rm -v "$PWD:/data" osrm/osrm-backend osrm-customize  /data/norte-latest.osrm
```

Gera os arquivos `.osrm*` que o serviço `osrm` do compose serve.

---

## 3. Subir Nominatim + OSRM

```bash
docker compose -f docker-compose.yml -f docker-compose.geo.yml up -d
```

- **Nominatim** importa o PBF na 1ª subida. Acompanhe com `docker logs -f sistrans-nominatim`.
- **OSRM** sobe rápido (usa os `.osrm*` já processados).

---

## 4. Apontar o backend

No `.env`:

```
NOMINATIM_URL=http://nominatim:8080
OSRM_URL=http://osrm:5000
```

Recrie o backend (`docker compose up -d backend`). Pronto — o autocomplete de
endereços e o cálculo de rota passam a usar as instâncias internas.

> Atualização periódica dos mapas: o Nominatim usa `REPLICATION_URL` para updates
> incrementais; para o OSRM, reprocesse (passo 2) quando baixar um PBF novo.
