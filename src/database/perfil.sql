-- Conteúdo editável do site (uma única linha, id = 1)
CREATE TABLE IF NOT EXISTS perfil (
  id            INTEGER       PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nome          VARCHAR(80)   NOT NULL,
  cargo         VARCHAR(120)  NOT NULL DEFAULT '',
  resumo        VARCHAR(400)  NOT NULL,
  sobre         VARCHAR(2000) NOT NULL,
  formacao      VARCHAR(200)  NOT NULL DEFAULT '',
  atuacao       VARCHAR(200)  NOT NULL DEFAULT '',
  idiomas       VARCHAR(200)  NOT NULL DEFAULT '',
  habilidades   VARCHAR(1000) NOT NULL DEFAULT '',
  email         VARCHAR(120),
  linkedin      VARCHAR(255),
  github        VARCHAR(255),
  foto          BYTEA,
  foto_tipo     VARCHAR(20),
  atualizado_em TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
