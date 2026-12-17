# Checklist de Segurança para Produção — SisTran

Fechamento dos pontos operacionais da auditoria (OWASP + LGPD). O código/config
já está pronto; aqui está **o que definir ao implantar**.

---

## 1. Segredos por ambiente (SEC-02)

Nada de segredo padrão em produção. No `.env` de produção defina:

| Variável | O que é | Como gerar |
|----------|---------|-----------|
| `JWT_SECRET` | Assinatura dos tokens JWT | `openssl rand -base64 48` |
| `APP_INITIAL_ADMIN_PASSWORD` | Senha real do admin `godmin` (aplicada na subida) | senha forte |
| `DB_PASSWORD` | Senha do PostgreSQL | senha forte |
| `TRACCAR_PASSWORD` (e `TRACCAR_USER`) | Conta que o backend usa no Traccar | senha forte |
| `NOMINATIM_DB_PASSWORD` | Só se usar o geo interno | senha forte |

- O backend **recusa subir** com o placeholder antigo de `JWT_SECRET` e exige ≥ 32 bytes.
- `APP_INITIAL_ADMIN_PASSWORD`: na subida, a senha do `godmin` passa a ser esse
  valor (o hash do seed deixa de ser a senha real). Ver `AdminPasswordInitializer`.
- Troque também as credenciais do Traccar no próprio Traccar após o 1º acesso.

---

## 2. HTTPS na borda + backend não exposto

- **TLS**: use o override de produção, que termina HTTPS no nginx, redireciona
  HTTP→HTTPS e envia HSTS:

  ```bash
  # coloque o certificado em docker/certs/{fullchain.pem,privkey.pem}
  # no .env: WEB_PORT=80  e  SWAGGER_ENABLED=false
  docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
  ```
  (Se houver um proxy/LB da organização terminando TLS antes, aponte-o para o nginx e
  garanta o header `X-Forwarded-Proto: https`.)

- **Backend não exposto**: a porta do backend agora escuta só em `127.0.0.1`
  (Swagger local funciona, mas não fica exposto à rede). Em produção o acesso é
  só pelo nginx (`/api`).

---

## 3. Swagger/OpenAPI desligado (SEC-05)

Em produção: `SWAGGER_ENABLED=false` (o `docker-compose.prod.yml` já força).
Isso desativa `/swagger-ui.html` e `/v3/api-docs`.

---

## 4. Geo interno (SEC-06 / LGPD art. 33)

Para não enviar endereços de viagem a servidores públicos no exterior, rode
Nominatim + OSRM próprios e aponte o backend a eles:

```
NOMINATIM_URL=http://nominatim:8080
OSRM_URL=http://osrm:5000
```

Recipe e passo a passo (import dos dados) em [`GEO-INTERNO.md`](./GEO-INTERNO.md)
+ `docker-compose.geo.yml`.

---

## 5. Retenção de dados (SEC-07 / SEC-12)

Já ativos (agendados). Ajuste os prazos conforme a política:

| Variável | Padrão | Dado |
|----------|--------|------|
| `RASTREAMENTO_RETENCAO_DIAS` | 180 | pontos de GPS |
| `app.chat.retencao-meses` | 3 | mensagens de chat |

Definir também retenção do `audit_log` conforme a norma interna.

---

## 6. Resumo do que NÃO deixar como está

- [ ] `JWT_SECRET`, `APP_INITIAL_ADMIN_PASSWORD`, `DB_PASSWORD`, `TRACCAR_PASSWORD` definidos e fortes
- [ ] `SWAGGER_ENABLED=false`
- [ ] TLS ativo (docker-compose.prod.yml) e `WEB_PORT=80`
- [ ] `NOMINATIM_URL` / `OSRM_URL` internos
- [ ] Traccar: `web.registration=false` (já) e porta 8082 **não** exposta externamente
- [ ] Prazos de retenção revisados
- [ ] Base legal do rastreamento documentada (ver [`LGPD.md`](./LGPD.md))
