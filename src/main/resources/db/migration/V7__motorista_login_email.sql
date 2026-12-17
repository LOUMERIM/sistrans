-- ============================================================
--  V7 — Login do motorista por e-mail
--
--  O login do motorista deixou de ser por documento de cadastro e passou a ser
--  pelo E-MAIL cadastrado (motoristas podem ser externos à instituição).
--  O documento de cadastro continua sendo a identidade INTERNA (subject do JWT),
--  então nada mais no esquema muda.
--
--  Para o e-mail servir de login, ele precisa ser único. Como o login é
--  case-insensitive, a unicidade também é: índice único sobre lower(email),
--  parcial (ignora motoristas sem e-mail cadastrado).
-- ============================================================

CREATE UNIQUE INDEX IF NOT EXISTS uk_motoristas_email_lower
    ON motoristas (lower(email))
    WHERE email IS NOT NULL;

COMMENT ON INDEX uk_motoristas_email_lower
    IS 'E-mail do motorista único (case-insensitive) — usado como login.';
