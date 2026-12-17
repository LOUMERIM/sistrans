# LGPD — Tratamento de Dados Pessoais no SisTran

Documento de conformidade com a Lei nº 13.709/2018 (LGPD). Cobre base legal,
finalidade, direitos do titular, retenção e transferência internacional.
Preencha os campos entre `«...»` com as definições da organização

- **Controlador:** «Nome da organização»

---

## 1. Dados pessoais tratados

| Categoria | Dados | Titular |
|-----------|-------|---------|
| Cadastro do motorista | nome, documento de cadastro, CNH e validade, telefone, e-mail | motorista |
| Autenticação | senha (hash BCrypt) | motorista / usuários |
| **Localização (GPS)** | posições durante a viagem (lat/long, velocidade, horário) | motorista |
| Comunicação | mensagens do chat da viagem | motorista / admin |
| Viagens/ocorrências | origem/destino, ocorrências relatadas | motorista |

> Não há tratamento de dados sensíveis (art. 5º, II) por finalidade própria. A
> localização não é sensível *per se*, mas revela hábitos — por isso recebe
> tratamento reforçado (minimização, retenção, transparência).

---

## 2. Base legal e finalidade (art. 6, 7)

| Tratamento | Finalidade | Base legal (art. 7) |
|-----------|-----------|---------------------|
| Cadastro/gestão do motorista | Gerir a frota e alocar viagens | Execução de contrato / obrigação legal do órgão |
| **Rastreamento GPS** | Segurança da viagem, gestão da frota, comprovação de percurso/KM | «Execução de contrato de trabalho/serviço» e/ou «exercício regular de competência do órgão» (art. 7, II/III) |
| Chat da viagem | Comunicação operacional motorista ↔ setor de transporte | Legítimo interesse / execução |
| Ocorrências | Registro de incidentes na rota | Obrigação legal / legítimo interesse |

**Princípios aplicados:** finalidade e adequação (o GPS só roda **durante a
viagem**, encerrando na conclusão), necessidade/minimização (não há tracking
fora da viagem), transparência (aviso no app — ver §4).

---

## 3. Transparência ao titular (art. 9)

- O app do motorista exibe um **aviso de privacidade** antes de iniciar o
  rastreamento, informando que a localização é registrada **durante a viagem**,
  a finalidade e por quanto tempo é retida.
- O texto completo do aviso está em «política de privacidade interna» e deve
  ser referenciado no termo/contrato do motorista.

---

## 4. Direitos do titular (art. 18)

| Direito | Como é atendido |
|---------|-----------------|
| Confirmação e **acesso** | `GET /api/motoristas/meus-dados` — o motorista vê os próprios dados (sem senha) |
| **Correção** | `PATCH /api/motoristas/meus-dados` — corrige telefone/e-mail |
| **Eliminação/anonimização** | Solicitada ao Encarregado; executada por `POST /api/motoristas/{id}/anonimizar` (SUPER_ADMIN), que anonimiza os dados pessoais preservando o histórico operacional exigido por lei |
| Portabilidade / informações sobre uso e compartilhamento | Atendimento formal pelo Encarregado |

**Fluxo de exclusão:** o titular solicita ao Encarregado → o controlador avalia
(retenção legal aplicável, art. 16) → se cabível, executa a **anonimização**
(irreversível: nome/título/CNH/telefone/e-mail removidos, viagens preservadas
de forma anônima). A exclusão total não é automática porque parte dos registros
tem guarda obrigatória.

---

## 5. Retenção e eliminação (art. 15, 16)

| Dado | Retenção | Mecanismo |
|------|----------|-----------|
| Pontos de GPS | «180 dias» (`RASTREAMENTO_RETENCAO_DIAS`) | expurgo agendado automático |
| Mensagens de chat | «3 meses» (`app.chat.retencao-meses`) | expurgo agendado |
| Auditoria (`audit_log`) | «definir» | «definir rotina» |
| Cadastro do motorista | Enquanto vínculo ativo + prazo legal | anonimização ao encerrar |

---

## 6. Transferência internacional (art. 33)

- **Geo (Nominatim/OSRM):** por padrão o código usa servidores públicos do
  OpenStreetMap (no exterior), o que caracteriza transferência internacional dos
  endereços de viagem. **Mitigação:** hospedar instâncias internas e apontar
  `NOMINATIM_URL`/`OSRM_URL` a elas (ver `SEGURANCA-PRODUCAO.md` §4).
- **Traccar:** self-hosted no próprio ambiente — sem transferência.

---

## 7. Segurança (art. 46)

Medidas técnicas implementadas (ver auditoria): senha forte/rotação de JWT,
rate limiting no login, revogação de token (logout), TLS/HSTS na borda, headers
de segurança, controle de acesso por papel + propriedade, trilha de auditoria,
tarjamento LGPD no chat, retenção/expurgo automáticos.

---

## 8. Relatório de Impacto (RIPD) — esboço para o rastreamento GPS

Recomendável elaborar um RIPD para o monitoramento de localização. Estrutura:

1. **Descrição do tratamento:** GPS do motorista durante a viagem, via app → backend → Traccar.
2. **Necessidade e proporcionalidade:** roda só na viagem; finalidade de segurança/gestão; sem tracking fora da viagem.
3. **Riscos ao titular:** revelação de hábitos/rotina; acesso indevido às posições.
4. **Medidas de mitigação:** minimização (só na viagem), retenção curta com expurgo, controle de acesso, auditoria, TLS, anonimização.
5. **Base legal e transparência:** §2 e §3 acima.
6. **Consulta ao Encarregado e decisão final:** «registrar».
