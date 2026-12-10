# Sistema de Reserva de Horários dos Laboratórios — IFPI Campus Angical

Aplicação web responsiva e acessível para consulta, solicitação e autorização de reservas de laboratórios de informática (07:00 às 17:20), desenvolvida seguindo práticas ágeis (**Scrum**) e diretrizes de acessibilidade **WCAG 2.1 AA / eMAG**.

🔗 **Acesse o sistema online:** [https://esterx10.github.io/reserva-laboratorios-ifpi/](https://esterx10.github.io/reserva-laboratorios-ifpi/)

---

## 📋 Escopo Funcional por Sprint (Scrum)

### Sprint 1 — Gestão Básica de Agenda
- **Consulta de Agenda:** Visualização dos 5 horários diários (`07:00` às `17:20`) distribuídos entre os **4 laboratórios** (*Laboratório 01* a *Laboratório 04*).
- **Registro de Reserva:** Solicitação de horários disponíveis via modal acessível com persistência de dados no navegador (`localStorage`).
- **Cancelamento de Reserva:** Liberação de horários com janela de confirmação explícita para evitar ações acidentais.

### Sprint 2 — Validação e Fluxo de Autorização
- **Verificação de Conflitos:** Bloqueio automático de reservas duplicadas e introdução do estado intermediário **Pendente de Autorização**.
- **Controle de Perfil e Autorização:** Alternância entre os perfis **Professor** e **Coordenador**, permitindo que a coordenação aprove (`Reservado`) ou recuse (`Disponível`) solicitações pendentes.

---

## ♿ Recursos de Acessibilidade (WCAG 2.1 AA / eMAG)

- **Identificação Não Dependente de Cor:** Todos os estados (`Disponível`, `Pendente de Autorização` e `Reservado`) combinam cor de alto contraste, ícone SVG e texto explícito.
- **Controles Visuais no Cabeçalho:** Ajuste dinâmico do tamanho da fonte (`A-` / `A+`) e ativação de modo **Alto Contraste**.
- **Navegação por Teclado e Leitores de Tela:** Estrutura semântica HTML5, gerenciamento de foco em modais (fechamento via tecla `Esc`), contorno de foco visível (`:focus-visible`) e anúncios dinâmicos com `aria-live`.
- **Responsividade Mobile-First:** Layout adaptável para celulares e desktops com áreas de toque mínimas de `44x44px`.

---

## 🛠️ Tecnologias e Estrutura do Projeto

- **`index.html`** — Estrutura semântica HTML5 e elementos acessíveis.
- **`style.css`** — Estilização responsiva, identidade institucional e tema de alto contraste.
- **`script.js`** — Regras de negócio, validação de conflitos, controle de perfis e persistência em `localStorage`.

---

## 🚀 Como Executar Localmente

1. Clone este repositório ou baixe os arquivos:
   ```bash
   git clone [https://github.com/esterx10/reserva-laboratorios-ifpi.git](https://github.com/esterx10/reserva-laboratorios-ifpi.git)
