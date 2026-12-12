# Sistema de Reserva de Horários dos Laboratórios — IFPI Campus Angical

Aplicação web responsiva e acessível para consulta, solicitação e autorização de reservas de laboratórios de informática (`07:00` às `17:20`), desenvolvida seguindo práticas ágeis (**Scrum**), diretrizes de acessibilidade **WCAG 2.1 AA / eMAG** e persistência em banco de dados relacional na nuvem.

🔗 **Acesse o sistema online:** [https://reserva-laboratorios-ifpi.vercel.app/](https://reserva-laboratorios-ifpi.vercel.app/)  
⚙️ **API Back-end (Render):** [https://reserva-laboratorios-ifpi.onrender.com/api/reservas](https://reserva-laboratorios-ifpi.onrender.com/api/reservas)

> **Nota sobre o servidor gratuito:** Como a API está hospedada no plano gratuito do Render, a primeira requisição após um período de inatividade pode levar cerca de 40 a 50 segundos enquanto o servidor reinicia.

---

## 📋 Escopo Funcional por Sprint (Scrum)

### Sprint 1 — Gestão Básica de Agenda
- **Consulta de Agenda:** Visualização dos 5 horários diários (`07:00` às `17:20`) distribuídos entre os **4 laboratórios** (*Laboratório 01* a *Laboratório 04*) via API REST.
- **Registro de Reserva:** Solicitação de horários disponíveis via modal acessível com gravação em banco de dados **MySQL** na nuvem.
- **Cancelamento de Reserva:** Liberação de horários com janela de confirmação explícita para evitar ações acidentais.

### Sprint 2 — Validação e Fluxo de Autorização
- **Verificação de Conflitos:** Bloqueio automático de reservas duplicadas no servidor (`HTTP 409`) e restrição `UNIQUE` no MySQL, com estado intermediário **Pendente de Autorização** e botão de **Simular Tentativa de Conflito**.
- **Controle de Perfil e Autorização:** Alternância entre os perfis **Professor** e **Coordenador**, permitindo que a coordenação aprove (`Reservado`) ou recuse (`Disponível`) solicitações pendentes.

---

## ♿ Recursos de Acessibilidade (WCAG 2.1 AA / eMAG)

- **Identificação Não Dependente de Cor:** Todos os estados (`Disponível`, `Pendente de Autorização` e `Reservado`) combinam cor de alto contraste, ícone SVG e texto explícito.
- **Controles Visuais no Cabeçalho:** Ajuste dinâmico do tamanho da fonte (`A-` / `A+`) e ativação de modo **Alto Contraste** (preferências salvas localmente).
- **Navegação por Teclado e Leitores de Tela:** Estrutura semântica HTML5, gerenciamento de foco em modais (fechamento via tecla `Esc`), contorno de foco visível (`:focus-visible`) e anúncios dinâmicos com `aria-live`.
- **Responsividade Mobile-First:** Layout adaptável para celulares e desktops com áreas de toque mínimas de `44x44px`.

---

## 🛠️ Tecnologias e Estrutura do Projeto

- **Front-end (Vercel):** HTML5 Semântico, CSS3, JavaScript (Vanilla JS)
- **Back-end (Render):** Node.js, Express, CORS
- **Banco de Dados (Aiven):** MySQL 8

```text
reserva-laboratorios-ifpi/
├── index.html          # Estrutura semântica HTML5 e elementos acessíveis
├── style.css           # Estilização responsiva, identidade institucional e tema de alto contraste
├── script.js           # Consumo da API REST, validação de conflitos, perfis e acessibilidade
├── README.md           # Documentação do projeto
└── backend/
    ├── server.js       # API REST em Node.js + Express conectada ao MySQL
    ├── schema.sql      # Script de criação das tabelas (laboratorios e reservas)
    └── package.json    # Dependências do servidor

