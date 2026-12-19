# Sistema de Reserva de Horários dos Laboratórios — IFPI Campus Angical

Sistema web responsivo e acessível para consulta, solicitação, edição e autorização de reservas dos laboratórios de informática do **IFPI — Campus Angical** (`07:00` às `22:00`, de segunda a sábado), desenvolvido com foco em usabilidade, acessibilidade (**WCAG 2.1 AA / eMAG**) e persistência relacional em **MySQL**.

- **Aplicação em produção (Vercel):** https://reserva-laboratorios-ifpi.vercel.app/
- **API Back-end (Render):** https://reserva-laboratorios-ifpi.onrender.com/api/reservas

> **Observação sobre o ambiente gratuito no Render:** após períodos de inatividade, a primeira requisição à API pode levar alguns segundos até a instância ser reativada.

---

## Tecnologias Utilizadas

- **Front-end (Vercel):**
  - HTML5 Semântico
  - CSS3 (layout responsivo *mobile-first*, modo de alto contraste e impressão/PDF)
  - JavaScript puro (Vanilla JS) com suporte bilíngue (**PT-BR / EN**) e recursos de acessibilidade (`A-` / `A+`, `:focus-visible`, `aria-live`, navegação por teclado)
- **Back-end (Render):**
  - Node.js
  - Express (`^5.3.0`)
  - `mysql2/promise` (`^3.26.6`)
  - `cors` (`^2.8.6`) e `dotenv` (`^18.0.10`)
  - Módulo nativo `crypto` (hash de senhas com `scrypt` e `timingSafeEqual`)
- **Banco de Dados:**
  - MySQL (controle transacional de reservas múltiplas e restrição `UNIQUE (laboratorio_id, data_reserva, horario_slot)` contra choques de horário)

---

## Principais Funcionalidades por Perfil

### Recursos Gerais (Todos os Usuários Autenticados)
- **Autenticação e Recuperação Orientada:** Login e criação de conta (novos cadastros recebem automaticamente o perfil `professor`), além do modal **"Esqueci minha senha?"** orientando o contato com a coordenação para redefinição.
- **Menu de Perfil:** Edição de nome, upload/remoção de foto de perfil (comprimida no navegador e salva no MySQL) e seção retrátil **"Alterar senha"** com validação da senha atual.
- **Consulta de Agenda (`07:00` às `22:00`):**
  - Alternância entre laboratórios cadastrados.
  - Navegação semanal (`Seg` a `Sáb`), botões `< Dia anterior`, `Hoje`, `Próximo dia >` e seletor de data.
  - Filtro por turno (**Manhã** `07:00–12:20`, **Tarde** `13:00–17:20`, **Noite** `18:00–22:00`) e por status (**Todos**, **Livres**, **Pendentes**, **Reservados**).
  - Impressão / exportação limpa em PDF da agenda do dia.
- **Acessibilidade e Internacionalização:** Ajuste de fonte (`80%` a `150%`), **Alto Contraste**, identificação de estados por cor + ícone SVG + texto e troca imediata de idioma (**PT-BR / EN**).

### Perfil: Professor
- Solicitar reserva de horários **Livres** (passando para o estado **Pendente de Autorização**), com campo opcional de **Descrição da atividade**.
- Realizar **reserva múltipla** selecionando vários horários no mesmo turno e/ou um intervalo de datas (excluindo domingos), com validação atômica de conflitos: caso qualquer horário esteja ocupado, nenhum registro é gravado parcialmente e os horários em conflito são informados.
- **Editar** (disciplina, horário e descrição da atividade) ou **Cancelar** apenas as suas **próprias** reservas.

### Perfil: Coordenador
- Todas as funcionalidades de consulta e solicitação de reserva.
- **Autorizar** (`Pendente de Autorização` -> `Reservado`) ou **Recusar** (`Pendente de Autorização` -> `Disponível`) solicitações pendentes.
- **Editar** ou **Cancelar** reservas de **qualquer** usuário.
- **Gestão de Laboratórios:** Cadastrar (`+ Novo Laboratório`), editar nome/campus (`Editar`) e excluir laboratórios (`Excluir Laboratório`), mantendo a lista vazia caso todos sejam removidos.
- **Painel Administrativo de Usuários (`Usuários`):**
  - Listar todos os usuários cadastrados (sem expor senhas).
  - Promover `Professor` a `Coordenador` ou rebaixar `Coordenador` para `Professor` (impedindo rebaixar a própria conta).
  - **Redefinir senha** temporária de qualquer usuário diretamente pelo painel.

---

## Estrutura de Pastas

```text
reserva-laboratorios-ifpi/
├── index.html             # Estrutura HTML5 semântica, tela de login, agenda e modais <dialog>
├── style.css              # Estilos responsivos, identidade IFPI e tema de alto contraste
├── script.js              # Lógica da interface, consumo da API REST via fetch e dicionário PT-BR/EN
├── README.md              # Documentação técnica do projeto
└── backend/
    ├── server.js          # Servidor Express com rotas REST e integração MySQL (mysql2/promise)
    ├── schema.sql         # Criação do banco, tabelas laboratorios/reservas e inserts iniciais
    ├── package.json       # Dependências do back-end (express, mysql2, cors, dotenv)
    ├── package-lock.json  # Lockfile das dependências Node.js
    └── .env               # Variáveis de ambiente locais (banco de dados e porta)
```

---

## Rotas da API (`backend/server.js`)

### Reservas
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/reservas` | Lista os laboratórios e as reservas da data informada (`?data=YYYY-MM-DD`, opcional `?laboratorio_id=`). |
| `POST` | `/api/reservas` | Cria solicitação única ou múltipla (`horarios`, `data_inicio`/`data_fim`, `datas`) com status `Pendente de Autorização` e checagem transacional de conflito (`409`). |
| `PUT` | `/api/reservas/:id` | Edita disciplina, horário, data, professor (coordenador) ou `descricao_atividade` (permitido ao dono ou coordenador, validando conflito `409`). |
| `PATCH` | `/api/reservas/:id/aprovar` | Aprova uma solicitação pendente, alterando o status para `Reservado`. |
| `DELETE` | `/api/reservas/:id` | Cancela reserva ou recusa solicitação (permitido ao dono da reserva ou ao coordenador; retorna `403` caso contrário). |

### Laboratórios
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/api/laboratorios` | Cadastra um novo laboratório. |
| `PUT` | `/api/laboratorios/:id` | Atualiza `nome` e `campus` do laboratório (exclusivo `coordenador`). |
| `DELETE` | `/api/laboratorios/:id` | Remove o laboratório e suas reservas vinculadas em transação (exclusivo `coordenador`). |

### Usuários (Exclusivo Coordenador)
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/usuarios` | Lista usuários cadastrados (`id`, `nome`, `email`, `perfil`, `criado_em`), sem expor senha. |
| `PATCH` | `/api/usuarios/:id/perfil` | Alterna o perfil do usuário entre `professor` e `coordenador` (bloqueia rebaixamento da própria conta). |
| `PATCH` | `/api/usuarios/:id/resetar-senha` | Define uma nova senha temporária com hash `scrypt` para o usuário informado. |

### Autenticação e Perfil
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/api/auth/cadastro` | Cadastra novo usuário forçando `perfil = 'professor'` e senha com hash `scrypt`. |
| `POST` | `/api/auth/login` | Autentica e-mail e senha e retorna `{ id, nome, email, perfil, foto_perfil }`. |
| `PUT` | `/api/auth/perfil` | Atualiza `nome` e/ou `foto_perfil` (URL ou Base64) do usuário autenticado. |
| `PUT` | `/api/auth/senha` | Altera a senha do usuário após validar `senhaAtual` contra o hash `scrypt` salvo (`401` se incorreta). |

---

## Como Rodar Localmente

### Pré-requisitos
- **Node.js** (v18+ recomendada)
- **MySQL** em execução local ou na nuvem

### 1. Configurar o banco de dados MySQL
1. Execute o script [backend/schema.sql](backend/schema.sql) no seu servidor MySQL para criar o banco `reserva_laboratorios` e as tabelas `laboratorios` e `reservas`.
2. Certifique-se também de que a tabela `usuarios` exista no banco `reserva_laboratorios` com as colunas utilizadas pela autenticação (`id`, `nome`, `email`, `senha`, `perfil`, `foto_perfil`, `criado_em`).

### 2. Configurar variáveis de ambiente e instalar dependências
1. No arquivo `backend/.env`, configure os dados de conexão com o MySQL:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=sua_senha
DB_NAME=reserva_laboratorios
PORT=3000
```

2. Instale as dependências e inicie o servidor:

```bash
cd backend
npm install
node server.js
```

O servidor iniciará em `http://localhost:3000` e também servirá os arquivos estáticos da raiz (`index.html`, `style.css` e `script.js`).

> **Apontar o front-end para a API local:** por padrão, `script.js` está configurado para consumir a API hospedada no Render (`https://reserva-laboratorios-ifpi.onrender.com`). Para testar localmente contra `http://localhost:3000`, ajuste temporariamente as constantes `API_BASE_URL`, `LABS_API_URL`, `AUTH_API_URL` e `USERS_API_URL` no topo de `script.js`.
