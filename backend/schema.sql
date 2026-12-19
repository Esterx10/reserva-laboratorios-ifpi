CREATE DATABASE IF NOT EXISTS reserva_laboratorios
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE reserva_laboratorios;

-- =========================================================
-- Tabela de Usuários (Autenticação, Perfil e Permissões)
-- =========================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  perfil ENUM('professor', 'coordenador') NOT NULL DEFAULT 'professor',
  foto_perfil LONGTEXT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =========================================================
-- Tabela de Laboratórios
-- =========================================================
CREATE TABLE IF NOT EXISTS laboratorios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(60) NOT NULL UNIQUE,
  nome VARCHAR(100) NOT NULL,
  campus VARCHAR(100) NOT NULL DEFAULT 'IFPI — Campus Angical',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =========================================================
-- Tabela de Reservas de Horários
-- Nota: backend/server.js grava a descrição da atividade na coluna
-- `atividade` e também a expõe como `descricao_atividade` nas respostas JSON.
-- =========================================================
CREATE TABLE IF NOT EXISTS reservas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  laboratorio_id INT NOT NULL,
  data_reserva DATE NOT NULL,
  horario_slot VARCHAR(20) NOT NULL,
  professor VARCHAR(120) NOT NULL,
  disciplina VARCHAR(150) NOT NULL,
  atividade VARCHAR(255) NULL,
  descricao_atividade VARCHAR(255) NULL,
  status ENUM('Pendente de Autorização', 'Reservado') NOT NULL DEFAULT 'Pendente de Autorização',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reservas_laboratorio
    FOREIGN KEY (laboratorio_id) REFERENCES laboratorios(id)
    ON DELETE CASCADE,
  CONSTRAINT uq_reserva_horario
    UNIQUE (laboratorio_id, data_reserva, horario_slot)
) ENGINE=InnoDB;

-- =========================================================
-- Script de migração seguro caso as tabelas já existam
-- (execute manualmente se estiver atualizando uma base antiga)
-- =========================================================
-- ALTER TABLE usuarios ADD COLUMN foto_perfil LONGTEXT NULL;
-- ALTER TABLE reservas ADD COLUMN atividade VARCHAR(255) NULL;
-- ALTER TABLE reservas ADD COLUMN descricao_atividade VARCHAR(255) NULL;

-- =========================================================
-- Dados iniciais dos laboratórios (sem senhas ou dados pessoais)
-- =========================================================
INSERT INTO laboratorios (id, codigo, nome, campus) VALUES
  (1, 'lab-1', 'Laboratório 01', 'IFPI — Campus Angical'),
  (2, 'lab-2', 'Laboratório 02', 'IFPI — Campus Angical'),
  (3, 'lab-3', 'Laboratório 03', 'IFPI — Campus Angical'),
  (4, 'lab-4', 'Laboratório 04', 'IFPI — Campus Angical')
ON DUPLICATE KEY UPDATE
  codigo = VALUES(codigo),
  nome = VALUES(nome),
  campus = VALUES(campus);
