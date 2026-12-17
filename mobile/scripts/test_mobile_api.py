#!/usr/bin/env python3
"""
Testes de FUNCIONALIDADE + INTEGRAÇÃO + DESEMPENHO (RNF001) do app do motorista,
batendo nos MESMOS endpoints reais que o mobile chama (src/api/*.ts) contra o
backend em execução. Não usa mocks: é o caminho real login -> dados -> chat.
"""
import json, time, statistics, urllib.request, urllib.error, concurrent.futures, sys

BACKEND = "http://127.0.0.1:8090"      # backend direto (tempo do app-server)
NGINX   = "http://localhost:8080"       # caminho real do mobile (proxy /api)
EMAIL   = "carlos@email.com"
SENHA   = "Teste@123"

# Alvo de referência do RNF001 para UX mobile (sem alvo formal no repo):
#  - p95 <= 1000 ms  (bom)      ;  p95 <= 2000 ms (aceitável)
ALVO_P95_MS = 1000.0

def req(method, url, token=None, body=None, timeout=20):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Content-Type", "application/json")
    if token: r.add_header("Authorization", f"Bearer {token}")
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            payload = resp.read()
            dt = (time.perf_counter() - t0) * 1000
            return resp.status, payload, dt
    except urllib.error.HTTPError as e:
        dt = (time.perf_counter() - t0) * 1000
        return e.code, e.read(), dt

PASS, FAIL = 0, 0
def check(nome, cond, detalhe=""):
    global PASS, FAIL
    ok = bool(cond)
    PASS += ok; FAIL += (not ok)
    print(f"  [{'PASS' if ok else 'FALHA'}] {nome}" + (f"  ({detalhe})" if detalhe else ""))
    return ok

def jload(b):
    try: return json.loads(b)
    except Exception: return None

def login_com_cooldown(max_espera=75):
    """Faz login; se bater no rate limit (429), espera a janela (60s) e tenta de novo."""
    esperou = 0
    while True:
        st, body, dt = req("POST", f"{BACKEND}/api/auth/login", body={"login": EMAIL, "senha": SENHA})
        if st != 429:
            return st, body, dt
        if esperou >= max_espera:
            return st, body, dt
        print(f"  (rate limit 429 ativo — aguardando 15s para a janela liberar...)")
        time.sleep(15); esperou += 15

# ------------------------------------------------------------------ #
print("=" * 64)
print("  TESTES FUNCIONAIS + INTEGRAÇÃO — App do Motorista (SisTran)")
print("=" * 64)

# 1) AUTENTICAÇÃO (fluxo real de 1º acesso já foi exercido antes; aqui normal)
print("\n[1] Autenticação")
st, body, dt = login_com_cooldown()
d = jload(body) or {}
check("POST /auth/login (200)", st == 200, f"HTTP {st}, {dt:.0f} ms")
check("resposta traz token JWT", bool(d.get("token")))
check("role == MOTORISTA", d.get("role") == "MOTORISTA", str(d.get("role")))
check("primeiroAcesso == false após senha definida", d.get("primeiroAcesso") is False)
TOKEN = d.get("token", "")

st, body, dt = req("POST", f"{BACKEND}/api/auth/login", body={"login": EMAIL, "senha": "errada"})
check("login com senha errada -> 401/429", st in (401, 429), f"HTTP {st}")

# Segurança: endpoint protegido sem token e com token inválido devem BARRAR.
# (O backend responde 403 nesses casos — ver ACHADO no relatório: idealmente 401
#  para o app distinguir 'sessão expirada' de 'sem permissão'.)
st, body, dt = req("GET", f"{BACKEND}/api/tarefas/minhas")  # sem token
check("endpoint protegido sem token é barrado (401/403)", st in (401, 403), f"HTTP {st}")
st, body, dt = req("GET", f"{BACKEND}/api/tarefas/minhas", "token.invalido.xyz")
check("token inválido é barrado (401/403)", st in (401, 403), f"HTTP {st}")

# 2) VIAGENS
print("\n[2] Viagens (tarefas)")
st, body, dt = req("GET", f"{BACKEND}/api/tarefas/minhas", TOKEN)
viagens = jload(body) or []
check("GET /tarefas/minhas (200)", st == 200, f"HTTP {st}, {dt:.0f} ms")
check("retorna lista de viagens", isinstance(viagens, list) and len(viagens) >= 1, f"{len(viagens)} viagens")
tid = viagens[0]["id"] if viagens else None
if tid:
    st, body, dt = req("GET", f"{BACKEND}/api/tarefas/{tid}", TOKEN)
    v = jload(body) or {}
    check(f"GET /tarefas/{tid} (200)", st == 200, f"HTTP {st}, {dt:.0f} ms")
    check("detalhe traz origem/destino", bool(v.get("descricaoOrigem")) and bool(v.get("descricaoDestino")))
    check("detalhe traz statusTarefa", bool(v.get("statusTarefa")), str(v.get("statusTarefa")))

# 3) CHAT
print("\n[3] Chat")
st, body, dt = req("GET", f"{BACKEND}/api/chat/minhas-conversas", TOKEN)
conversas = jload(body) or []
check("GET /chat/minhas-conversas (200)", st == 200, f"HTTP {st}, {dt:.0f} ms")
check("retorna conversas", isinstance(conversas, list), f"{len(conversas)} conversas")
ctid = conversas[0]["tarefaId"] if conversas else tid
if ctid:
    st, body, dt = req("GET", f"{BACKEND}/api/chat/tarefas/{ctid}/mensagens", TOKEN)
    msgs = jload(body) or []
    check(f"GET /chat/tarefas/{ctid}/mensagens (200)", st == 200, f"HTTP {st}, {dt:.0f} ms")
    check("histórico é uma lista", isinstance(msgs, list), f"{len(msgs)} mensagens")
    n0 = len(msgs)
    # Integração de escrita: enviar mensagem e confirmar que aparece
    st, body, dt = req("POST", f"{BACKEND}/api/chat/tarefas/{ctid}/mensagens", TOKEN,
                       body={"conteudo": "Teste automatizado de integração — pode ignorar."})
    nova = jload(body) or {}
    check("POST mensagem (201 Created)", st in (200, 201), f"HTTP {st}, {dt:.0f} ms")
    check("mensagem criada com id", bool(nova.get("id")))
    st, body, dt = req("GET", f"{BACKEND}/api/chat/tarefas/{ctid}/mensagens", TOKEN)
    msgs2 = jload(body) or []
    check("mensagem persistida (histórico cresceu)", len(msgs2) == n0 + 1, f"{n0} -> {len(msgs2)}")

# 4) OCORRÊNCIAS
print("\n[4] Ocorrências")
st, body, dt = req("GET", f"{BACKEND}/api/ocorrencias/minhas", TOKEN)
check("GET /ocorrencias/minhas (200)", st == 200, f"HTTP {st}, {dt:.0f} ms")
check("retorna lista", isinstance(jload(body), list))

print(f"\n>> FUNCIONAIS/INTEGRAÇÃO: {PASS} passaram, {FAIL} falharam")

# ------------------------------------------------------------------ #
#  RNF001 — DESEMPENHO / TEMPO DE RESPOSTA
# ------------------------------------------------------------------ #
print("\n" + "=" * 64)
print("  RNF001 — DESEMPENHO E TEMPO DE RESPOSTA")
print("=" * 64)

def bench(nome, method, url, token=None, body=None, n=30):
    tempos = []
    erros = 0
    for _ in range(n):
        st, _, dt = req(method, url, token, body)
        if st >= 400: erros += 1
        tempos.append(dt)
    tempos.sort()
    p = lambda q: tempos[min(len(tempos)-1, int(q*len(tempos)))]
    return {
        "nome": nome, "n": n, "erros": erros,
        "min": tempos[0], "avg": statistics.mean(tempos),
        "p50": p(0.50), "p95": p(0.95), "max": tempos[-1],
    }

endpoints = [
    ("GET /tarefas/minhas",           "GET",  f"{BACKEND}/api/tarefas/minhas", TOKEN, None),
    (f"GET /tarefas/{tid}",           "GET",  f"{BACKEND}/api/tarefas/{tid}", TOKEN, None),
    ("GET /chat/minhas-conversas",    "GET",  f"{BACKEND}/api/chat/minhas-conversas", TOKEN, None),
    (f"GET /chat/.../mensagens",      "GET",  f"{BACKEND}/api/chat/tarefas/{ctid}/mensagens", TOKEN, None),
    ("GET /ocorrencias/minhas",       "GET",  f"{BACKEND}/api/ocorrencias/minhas", TOKEN, None),
]

print(f"\n{'Endpoint':<30}{'n':>4}{'min':>8}{'avg':>8}{'p50':>8}{'p95':>9}{'max':>8}  {'RNF001'}")
print("-" * 90)
piores = []
for nome, m, url, tok, b in endpoints:
    r = bench(nome, m, url, tok, b, n=30)
    piores.append(r["p95"])
    veredito = "OK" if r["p95"] <= ALVO_P95_MS else "REVER"
    print(f"{nome:<30}{r['n']:>4}{r['min']:>7.0f}{r['avg']:>8.0f}{r['p50']:>8.0f}{r['p95']:>9.0f}{r['max']:>8.0f}  {veredito}"
          + (f"  ({r['erros']} erros)" if r['erros'] else ""))
print("-" * 90)
print(f"(tempos em ms; alvo de referência RNF001: p95 <= {ALVO_P95_MS:.0f} ms)")

# Login medido à parte (rate-limit de 8/min): poucas amostras espaçadas.
print("\n[Login] POST /auth/login — 5 amostras espaçadas (BCrypt; protegido por rate-limit 8/min)")
lts = []
for _ in range(5):
    st, _, dt = req("POST", f"{BACKEND}/api/auth/login", body={"login": EMAIL, "senha": SENHA})
    if st == 200: lts.append(dt)
    time.sleep(0.4)
if lts:
    lts.sort()
    print(f"  n={len(lts)} | min {lts[0]:.0f} ms | avg {statistics.mean(lts):.0f} ms | max {lts[-1]:.0f} ms  "
          + ("OK" if lts[-1] <= ALVO_P95_MS else "REVER"))
else:
    print("  (todas as amostras retornaram rate-limit 429 — proteção anti-brute-force ativa)")

# Concorrência (RNF001 sob carga) — espelha o PERF-01, mas no endpoint do mobile
print("\n[Carga] 50 requisições concorrentes em GET /tarefas/minhas")
def one(_):
    st, _, dt = req("GET", f"{BACKEND}/api/tarefas/minhas", TOKEN)
    return st, dt
with concurrent.futures.ThreadPoolExecutor(max_workers=50) as ex:
    res = list(ex.map(one, range(50)))
tempos = sorted(d for _, d in res)
erros = sum(1 for st, _ in res if st >= 400)
p95 = tempos[int(0.95*len(tempos))]
print(f"  min {tempos[0]:.0f} ms | p50 {tempos[len(tempos)//2]:.0f} ms | p95 {p95:.0f} ms | max {tempos[-1]:.0f} ms | erros {erros}")
print(f"  {'OK' if p95 <= 2000 and erros == 0 else 'REVER'} (sob 50 conexões simultâneas)")

# Overhead do proxy nginx (caminho real do mobile) vs backend direto
print("\n[Proxy] GET /tarefas/minhas — backend direto vs via nginx (10x)")
for label, base in [("direto :8090", BACKEND), ("nginx  :8080", NGINX)]:
    ts = sorted(req("GET", f"{base}/api/tarefas/minhas", TOKEN)[2] for _ in range(10))
    print(f"  {label}: p50 {ts[len(ts)//2]:.0f} ms | p95 {ts[int(0.9*len(ts))]:.0f} ms")

print("\n>> RNF001: pior p95 entre os endpoints = %.0f ms" % max(piores))
sys.exit(0 if FAIL == 0 else 1)
