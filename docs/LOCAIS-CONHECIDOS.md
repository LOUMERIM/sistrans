# Locais conhecidos (unidades, postos, sede) e a busca de endereço

O mapa público (OpenStreetMap/Nominatim) costuma não conhecer prédios internos da organização, ou conhece com nomes
diferentes; uma busca como "Unidade 1" pode devolver um lugar homônimo em outra cidade. Por isso o SisTran mantém a
tabela `local_conhecido` (migração V17) e o autocomplete de endereço (viagens do admin e solicitação do solicitante)
consulta **primeiro** essa tabela e só depois o mapa público.

## Como a busca funciona
1. **Locais conhecidos** — ignora acento e maiúsculas; entende "Unidade 1", "UN1", "1ª unidade", "unidade Campinas",
   município, apelidos e pedaço do endereço. Com o campo vazio, lista as unidades e a sede (atalhos).
2. **Mapa público** — primeiro a região configurada em `NOMINATIM_VIEWBOX` (`app.nominatim.viewbox`; vazio = país todo).
   O país inteiro só entra se nada da região foi achado **e** o texto não fala de unidade/sede.
3. Se o mapa público não responder, a lista mostra os locais conhecidos e a tela avisa
   (cabeçalho `X-Geo-Aviso`). Respostas do mapa ficam 10 min em cache; após uma falha há uma pausa de 30 s.

## Cadastro (menu **Locais**, só administrador)
Cada local tem nome, apelidos, tipo, município, endereço, latitude/longitude e **precisão**:
`EXATA` (ponto do prédio), `RUA` (ponto da via) ou `CIDADE` (centro do município). Locais com precisão aproximada aparecem
na lista como "local aproximado". Origem: `AGENDAMENTO` (sincronizado) ou `MANUAL` (editado aqui).

## Sincronização com o sistema de agendamento
O agendamento ([Agenda Fácil](https://github.com/LOUMERIM/agendamento)) é a fonte do endereço de unidades e postos: `GET {AGENDAMENTO_URL}/api/agendamentos/publico/locais`
(público: só locais **publicados**, com endereço, coordenadas e precisão).

- Ligue com a variável `AGENDAMENTO_URL` (ex.: `https://agendamento.exemplo.com.br`). Vazia = desligada.
- Roda todo dia às 03:30 (`app.agendamento.sincronizacao-cron`) e no botão **Sincronizar com o agendamento**.
- Unidade "Unidade 3", "UN3" ou "3ª unidade" do agendamento vira a chave `UN-3`; os demais viram `AGENDAMENTO-<id>`.
- Local editado à mão (`MANUAL`) **nunca** é sobrescrito. Local que o agendamento deixou de publicar é desativado
  (somente os de origem `AGENDAMENTO`). Local sem coordenadas no agendamento é ignorado.
