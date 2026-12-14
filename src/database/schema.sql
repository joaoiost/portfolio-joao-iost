-- Esquema do banco (PostgreSQL)
CREATE TABLE IF NOT EXISTS projetos (
  id            SERIAL PRIMARY KEY,
  titulo        VARCHAR(120)  NOT NULL,
  descricao     VARCHAR(1000) NOT NULL,
  tecnologias   VARCHAR(255)  NOT NULL,
  categoria     VARCHAR(40)   NOT NULL,
  ano           INTEGER       NOT NULL CHECK (ano BETWEEN 2000 AND 2100),
  destaque      BOOLEAN       NOT NULL DEFAULT FALSE,
  link_repo     VARCHAR(255),
  link_demo     VARCHAR(255),
  criado_em     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projetos_categoria ON projetos (categoria);
CREATE INDEX IF NOT EXISTS idx_projetos_ano ON projetos (ano);
