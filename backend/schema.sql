CREATE DATABASE IF NOT EXISTS reserva_laboratorios
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE reserva_laboratorios;

CREATE TABLE IF NOT EXISTS laboratorios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL UNIQUE,
  nome VARCHAR(100) NOT NULL,
  campus VARCHAR(100) NOT NULL DEFAULT 'IFPI — Campus Angical',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reservas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  laboratorio_id INT NOT NULL,
  data_reserva DATE NOT NULL,
  horario_slot VARCHAR(20) NOT NULL,
  professor VARCHAR(120) NOT NULL,
  disciplina VARCHAR(150) NOT NULL,
  status ENUM('Pendente de Autorização', 'Reservado') NOT NULL DEFAULT 'Pendente de Autorização',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reservas_laboratorio
    FOREIGN KEY (laboratorio_id) REFERENCES laboratorios(id)
    ON DELETE CASCADE,
  CONSTRAINT uq_reserva_horario
    UNIQUE (laboratorio_id, data_reserva, horario_slot)
) ENGINE=InnoDB;

-- Inserts iniciais dos laboratórios do IFPI Campus Angical
INSERT INTO laboratorios (id, codigo, nome, campus) VALUES
  (1, 'lab-1', 'Laboratório 01', 'IFPI — Campus Angical'),
  (2, 'lab-2', 'Laboratório 02', 'IFPI — Campus Angical'),
  (3, 'lab-3', 'Laboratório 03', 'IFPI — Campus Angical'),
  (4, 'lab-4', 'Laboratório 04', 'IFPI — Campus Angical')
ON DUPLICATE KEY UPDATE
  codigo = VALUES(codigo),
  nome = VALUES(nome),
  campus = VALUES(campus);

-- Dados iniciais de exemplo para a data atual
INSERT IGNORE INTO reservas (laboratorio_id, data_reserva, horario_slot, professor, disciplina, status) VALUES
  (1, CURDATE(), 'slot-1', 'Prof. Carlos Eduardo Mendes', 'Algoritmos e Programação I', 'Reservado'),
  (1, CURDATE(), 'slot-2', 'Prof. Carlos Eduardo Mendes', 'Algoritmos e Programação I', 'Reservado'),
  (1, CURDATE(), 'slot-4', 'Profa. Mariana Alves Costa', 'Banco de Dados Relacionais', 'Reservado'),
  (2, CURDATE(), 'slot-2', 'Profa. Fernanda Lima Rocha', 'Desenvolvimento Web Front-end', 'Reservado'),
  (2, CURDATE(), 'slot-3', 'Profa. Fernanda Lima Rocha', 'Desenvolvimento Web Front-end', 'Reservado'),
  (2, CURDATE(), 'slot-5', 'Prof. Ricardo Nogueira Silva', 'Engenharia de Software II', 'Reservado'),
  (3, CURDATE(), 'slot-1', 'Prof. Antônio Marcos Pereira', 'Redes de Computadores', 'Reservado'),
  (3, CURDATE(), 'slot-3', 'Profa. Beatriz Oliveira Santos', 'Computação em Nuvem', 'Pendente de Autorização'),
  (3, CURDATE(), 'slot-4', 'Prof. Antônio Marcos Pereira', 'Sistemas Operacionais', 'Reservado'),
  (3, CURDATE(), 'slot-5', 'Profa. Juliana Ferreira Dias', 'Segurança da Informação', 'Reservado'),
  (4, CURDATE(), 'slot-3', 'Prof. Lucas Henrique Barros', 'Inteligência Artificial Aplicada', 'Reservado');
