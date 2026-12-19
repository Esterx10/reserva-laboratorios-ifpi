(function () {
  "use strict";

  const API_BASE_URL = "https://reserva-laboratorios-ifpi.onrender.com/api/reservas";
  const LABS_API_URL = "https://reserva-laboratorios-ifpi.onrender.com/api/laboratorios";
  const AUTH_API_URL = "https://reserva-laboratorios-ifpi.onrender.com/api/auth";
  const USERS_API_URL = "https://reserva-laboratorios-ifpi.onrender.com/api/usuarios";

  const STORAGE_KEYS = {
    profile: "lab_active_profile_v1",
    user: "lab_logged_user_v1",
    profilePrefs: "lab_profile_prefs_v1",
    language: "lab_lang_v1",
    fontScale: "lab_a11y_font_scale_v1",
    highContrast: "lab_a11y_high_contrast_v1"
  };

  const FONT_LIMITS = {
    min: 80,
    max: 150,
    step: 10,
    defaultScale: 100
  };

  const SHIFTS = [
    {
      id: "manha",
      title: "Turno da Manhã (07:00 às 12:20)",
      titleEn: "Morning Shift (07:00 to 12:20)",
      slots: [
        { id: "slot-1", time: "07:00 - 08:00", period: "1º Horário - Manhã", periodEn: "1st Slot - Morning" },
        { id: "slot-2", time: "08:00 - 09:00", period: "2º Horário - Manhã", periodEn: "2nd Slot - Morning" },
        { id: "slot-3", time: "09:00 - 10:00", period: "3º Horário - Manhã", periodEn: "3rd Slot - Morning" },
        { id: "slot-4", time: "10:20 - 11:20", period: "4º Horário - Manhã", periodEn: "4th Slot - Morning" },
        { id: "slot-5", time: "11:20 - 12:20", period: "5º Horário - Manhã", periodEn: "5th Slot - Morning" }
      ]
    },
    {
      id: "tarde",
      title: "Turno da Tarde (13:00 às 17:20)",
      titleEn: "Afternoon Shift (13:00 to 17:20)",
      slots: [
        { id: "slot-6", time: "13:00 - 14:00", period: "6º Horário - Tarde", periodEn: "6th Slot - Afternoon" },
        { id: "slot-7", time: "14:00 - 15:00", period: "7º Horário - Tarde", periodEn: "7th Slot - Afternoon" },
        { id: "slot-8", time: "15:20 - 16:20", period: "8º Horário - Tarde", periodEn: "8th Slot - Afternoon" },
        { id: "slot-9", time: "16:20 - 17:20", period: "9º Horário - Tarde", periodEn: "9th Slot - Afternoon" }
      ]
    },
    {
      id: "noite",
      title: "Turno da Noite (18:00 às 22:00)",
      titleEn: "Evening Shift (18:00 to 22:00)",
      slots: [
        { id: "slot-10", time: "18:00 - 19:00", period: "10º Horário - Noite", periodEn: "10th Slot - Evening" },
        { id: "slot-11", time: "19:00 - 20:00", period: "11º Horário - Noite", periodEn: "11th Slot - Evening" },
        { id: "slot-12", time: "20:00 - 21:00", period: "12º Horário - Noite", periodEn: "12th Slot - Evening" },
        { id: "slot-13", time: "21:00 - 22:00", period: "13º Horário - Noite", periodEn: "13th Slot - Evening" }
      ]
    }
  ];

  const I18N = {
    "pt-BR": {
      pageTitle: "IFPI — Campus Angical | Sistema de Reserva de Horários dos Laboratórios",
      skipLink: "Ir para o conteúdo principal",
      loginHeroSys: "Reserva de Laboratórios",
      loginHeroHeadline: "Gestão simples para os laboratórios.",
      loginHeroBody: "Consulte horários disponíveis, solicite reservas por turno e acompanhe autorizações em um só lugar.",
      loginHeroHours: "Horário de atendimento: 07:00 às 22:00",
      loginTitle: "Acesso ao sistema",
      loginSubtitle: "Use seu e-mail institucional para continuar.",
      authTabsAria: "Tipo de acesso",
      authTabLogin: "Entrar",
      authTabRegister: "Criar conta",
      authLabelName: "Nome completo",
      authPlaceholderName: "Ex.: Prof. Maria Souza",
      authLabelEmail: "E-mail",
      authPlaceholderEmail: "nome@ifpi.edu.br",
      authLabelPassword: "Senha",
      authPlaceholderPassword: "Sua senha",
      authBtnLogin: "Entrar",
      authBtnRegister: "Cadastrar",
      authErrRequired: "Preencha todos os campos obrigatórios.",
      authErrGeneric: "Não foi possível autenticar.",
      authErrConnection: "Erro de conexão com o servidor.",
      authToastRegister: "Conta criada! {name} ({role}).",
      authToastWelcome: "Bem-vindo(a), {name} ({role}).",
      appTitle: "Sistema de Reserva de Horários dos Laboratórios",
      appSubtitle: "Consulta e agendamento diário dos laboratórios (07:00 às 22:00)",
      a11yFontGroupAria: "Acessibilidade: tamanho da fonte",
      btnFontDecreaseAria: "Diminuir tamanho da fonte",
      btnFontIncreaseAria: "Aumentar tamanho da fonte",
      profilePopoverAria: "Menu do perfil do usuário",
      profileChangePhoto: "Alterar foto",
      profileRemovePhoto: "Remover foto",
      profileLabelName: "Alterar nome",
      profilePlaceholderName: "Seu nome",
      profileSaveName: "Salvar",
      profileLogout: "Sair",
      langGroupAria: "Selecionar idioma",
      themeGroupAria: "Tema visual",
      btnHighContrastAria: "Alternar tema de alto contraste",
      btnThemeLabel: "Alto Contraste",
      selectorHeading: "Selecione o laboratório para consultar a agenda",
      labTablistAria: "Laboratórios disponíveis",
      btnNewLab: "+ Novo Laboratório",
      btnNewLabAria: "Adicionar novo laboratório",
      btnEditLab: "Editar",
      btnEditLabAria: "Editar laboratório selecionado",
      editLabBtnAria: "Editar {name}",
      btnDeleteLab: "Excluir Laboratório",
      btnDeleteLabAria: "Excluir laboratório selecionado",
      deleteLabBtnAria: "Excluir {name}",
      btnUsers: "Usuários",
      btnUsersAria: "Gerenciar usuários do sistema",
      btnPrintAria: "Imprimir agenda do dia ou salvar em PDF",
      btnPrintLabel: "Imprimir Agenda",
      statusFiltersAria: "Filtrar horários por status",
      filterAll: "Todos",
      filterAvailable: "Livres",
      filterPending: "Pendentes",
      filterReserved: "Reservados",
      weekNavAria: "Selecionar dia da semana",
      weekDaysListAria: "Dias da semana de segunda a sábado",
      dateStepControlsAria: "Navegação rápida por dia",
      btnPrevDay: "< Dia anterior",
      btnPrevDayAria: "Ir para o dia anterior",
      btnToday: "Hoje",
      btnTodayAria: "Voltar para a data de hoje",
      btnNextDay: "Próximo dia >",
      btnNextDayAria: "Ir para o próximo dia",
      otherDateLabel: "Outra data:",
      inputDateAgendaAria: "Escolher outra data no calendário",
      shiftTabsBarAria: "Filtrar por turno",
      shiftTablistAria: "Turnos do dia",
      shiftMorning: "Manhã",
      shiftAfternoon: "Tarde",
      shiftEvening: "Noite",
      btnCloseConflictAria: "Fechar alerta de conflito",
      reserveModalTitle: "Registrar Reserva de Horário",
      reserveModalDesc: "Preencha os dados obrigatórios para enviar a solicitação de reserva.",
      reserveModalCloseAria: "Fechar janela de reserva",
      reserveSummaryAria: "Resumo do horário selecionado",
      labelLab: "Laboratório",
      labelTime: "Horário",
      reserveFieldProfessor: "Nome do Professor",
      reservePlaceholderProfessor: "Ex.: Prof. João Silva",
      reserveFieldSubject: "Matéria / Disciplina",
      reservePlaceholderSubject: "Ex.: Programação Web",
      reserveFieldActivity: "Descrição da atividade",
      optionalTag: "(opcional)",
      reservePlaceholderActivity: "Ex.: Aula prática, Prova",
      editSlotLabel: "Horário da Reserva",
      reserveDateRangeTitle: "Repetir em vários dias (opcional):",
      reserveStartDate: "Data inicial",
      reserveEndDate: "Data final",
      reserveDateRangeHint: "Para apenas 1 dia, mantenha a data final igual à inicial.",
      reserveMultiSlotTitle: "Também reservar neste turno (opcional):",
      btnCancel: "Cancelar",
      btnConfirmReservation: "Confirmar Reserva",
      editReserveModalTitle: "Editar Reserva de Horário",
      editReserveModalDesc: "Atualize a disciplina, o horário ou a descrição da atividade.",
      btnSaveChanges: "Salvar Alterações",
      btnEditReserve: "Editar",
      editLabTitle: "Editar Laboratório",
      editLabDesc: "Atualize o nome ou as informações do laboratório selecionado.",
      editLabCloseAria: "Fechar janela de edição de laboratório",
      editLabCampusLabel: "Campus / Localização",
      editLabCampusPlaceholder: "Ex.: IFPI — Campus Angical",
      toastLabUpdated: "Laboratório \"{name}\" atualizado com sucesso!",
      errEditLab: "Erro ao atualizar laboratório.",
      usersModalTitle: "Gerenciar Usuários",
      usersModalDesc: "Promova professores a coordenadores ou rebaixe permissões de acesso.",
      usersModalCloseAria: "Fechar janela de usuários",
      btnClose: "Fechar",
      usersLoading: "Carregando lista de usuários...",
      usersEmpty: "Nenhum usuário cadastrado.",
      usersLoadError: "Não foi possível carregar os usuários.",
      usersRoleUpdateError: "Não foi possível alterar o perfil do usuário.",
      usersSelfBadge: "Sua conta",
      usersCreatedAt: "Cadastro em {date}",
      usersPromoteBtn: "Promover a Coordenador",
      usersDemoteBtn: "Rebaixar para Professor",
      usersRoleUpdatedToast: "Perfil de {name} alterado para {role}.",
      deleteLabTitle: "Excluir Laboratório",
      deleteLabDesc: "Tem certeza de que deseja excluir este laboratório? Todas as reservas vinculadas também serão removidas.",
      deleteLabCloseAria: "Fechar janela de exclusão de laboratório",
      deleteLabContextAria: "Laboratório selecionado para exclusão",
      btnKeepLab: "Manter Laboratório",
      btnConfirmDelete: "Confirmar Exclusão",
      cancelModalTitle: "Confirmar Cancelamento",
      cancelModalDesc: "Tem certeza de que deseja cancelar esta reserva? O horário voltará a ficar disponível.",
      cancelModalCloseAria: "Fechar janela de confirmação de cancelamento",
      cancelModalContextAria: "Dados da reserva selecionada para cancelamento",
      labelResponsibleProf: "Professor Responsável",
      btnKeepReservation: "Manter Reserva",
      btnConfirmCancellation: "Confirmar Cancelamento",
      newLabTitle: "Novo Laboratório",
      newLabDesc: "Informe o nome do novo laboratório para adicioná-lo à agenda.",
      newLabCloseAria: "Fechar janela de novo laboratório",
      newLabFieldName: "Nome do Laboratório",
      newLabPlaceholderName: "Ex.: Laboratório 05 - Redes",
      btnSaveLab: "Salvar Laboratório",
      footerInfo: "IFPI — Campus Angical • Agenda diária de ocupação dos laboratórios (07:00 às 22:00).",
      weekDaysShort: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
      sundayTitle: "Domingo não possui horário de reserva.",
      sundayDetail: "Selecione uma data de segunda-feira a sábado.",
      dateChangedAnnounce: "Data alterada para {date}. {summary}",
      apiConnectErrTitle: "Não foi possível conectar ao servidor da API.",
      apiConnectErrDetail: "Aguarde alguns segundos (o servidor gratuito pode estar iniciando) ou verifique se a API e o banco estão ativos.",
      emptyLabsTitle: "Nenhum laboratório cadastrado",
      emptyLabsDescCoord: "Ainda não há laboratórios cadastrados. Clique em \"+ Novo Laboratório\" para adicionar o primeiro laboratório.",
      emptyLabsDescProf: "Ainda não há laboratórios cadastrados para consulta ou reserva.",
      emptyLabsAnnouncement: "Nenhum laboratório cadastrado.",
      scheduleTitlePattern: "{name} — Grade Horária Diária",
      emptyFilterShift: "Nenhum horário neste turno corresponde ao filtro selecionado.",
      availSingular: "1 horário disponível",
      availPlural: "{count} horários disponíveis",
      pendSingular: "1 pendente de autorização",
      pendPlural: "{count} pendentes de autorização",
      resSingular: "1 reservado",
      resPlural: "{count} reservados",
      summaryAnnouncementPattern: "Exibindo agenda de {labName}: {avail}, {pend} e {res}.",
      statusAvailable: "Disponível",
      statusPending: "Pendente de Autorização",
      statusReserved: "Reservado",
      slotFreeNote: "Horário livre para agendamento.",
      slotSubjectLabel: "Matéria / Disciplina",
      slotSubjectMissing: "Não informada",
      slotProfLabel: "Professor Responsável",
      slotProfMissing: "Não atribuído",
      slotProfMissingCancel: "Não informado",
      slotActivityLabel: "Atividade da Aula",
      btnReserveAria: "Reservar horário {time} ({period}) em {lab}",
      btnReserveLabel: "Reservar Horário",
      btnAuthorize: "Autorizar",
      btnReject: "Recusar",
      btnCancelReserve: "Cancelar Reserva",
      conflictMain: "Conflito detectado: este laboratório já possui uma solicitação pendente ou está reservado neste horário.",
      toastCloseAria: "Fechar notificação",
      errReserveGeneric: "Não foi possível registrar a reserva.",
      errNetwork: "Erro de conexão com o servidor. Aguarde alguns segundos e tente novamente.",
      errProfRequired: "Informe o nome do professor responsável.",
      errSubjectRequired: "Informe a matéria ou disciplina da aula.",
      conflictServerDetail: "Horário bloqueado pelo servidor (HTTP 409): {lab} ({time}).",
      toastReserveOne: "Solicitação registrada: {lab} ({time}) — {subject}, {prof}. Estado: Pendente de Autorização.",
      toastReserveMany: "{count} solicitações registradas em {lab} — {subject}, {prof}. Estado: Pendente de Autorização.",
      errDeleteReserve: "Erro ao excluir reserva no servidor.",
      toastCancelSuccess: "Reserva cancelada: {lab} ({time}) agora está disponível.",
      errCancelReserve: "Não foi possível cancelar a reserva.",
      errApproveReserve: "Erro ao aprovar solicitação.",
      toastApproveSuccess: "Solicitação autorizada: {lab} ({time}) — {subject}, {prof}. Estado: Reservado.",
      errAuthorize: "Não foi possível autorizar a solicitação.",
      toastRejectSuccess: "Solicitação recusada: {lab} ({time}) retornou para Disponível.",
      errReject: "Não foi possível recusar a solicitação.",
      errLabNameRequired: "Informe o nome do laboratório.",
      errSaveLab: "Erro ao salvar laboratório.",
      errApiConnection: "Erro de conexão com a API.",
      toastLabAdded: "Laboratório \"{name}\" adicionado com sucesso!",
      errDeleteLab: "Não foi possível excluir o laboratório.",
      toastLabDeleted: "Laboratório \"{name}\" excluído com sucesso.",
      fontScaleAnnounce: "Tamanho da fonte ajustado para {scale}%.",
      fontMaxAnnounce: "Tamanho máximo da fonte já atingido ({max}%).",
      fontMinAnnounce: "Tamanho mínimo da fonte já atingido ({min}%).",
      hcOn: "Modo de alto contraste ativado.",
      hcOff: "Modo de alto contraste desativado.",
      filterAppliedAnnounce: "Filtro aplicado: {label}.",
      shiftShowingPrefix: "Exibindo ",
      langChangedAnnounce: "Idioma alterado para Português.",
      userFallbackName: "Usuário",
      roleCoord: "Coordenador",
      roleProf: "Professor",
      profileNameUpdated: "Nome atualizado para {name}.",
      profilePhotoUpdated: "Foto de perfil atualizada.",
      profilePhotoError: "Não foi possível carregar a imagem selecionada.",
      profilePhotoRemoved: "Foto de perfil removida.",
      profileUpdateError: "Não foi possível salvar as alterações do perfil.",
      errDateRangeOrder: "A data final deve ser igual ou posterior à data inicial.",
      errEditReserve: "Não foi possível atualizar a reserva.",
      toastEditReserveSuccess: "Reserva atualizada com sucesso: {lab} ({time}).",
      profilePasswordSectionTitle: "Alterar senha",
      profileCurrentPasswordLabel: "Senha atual",
      profileCurrentPasswordPlaceholder: "Digite sua senha atual",
      profileNewPasswordLabel: "Nova senha",
      profileNewPasswordPlaceholder: "Mínimo de 6 caracteres",
      profileConfirmPasswordLabel: "Confirmar nova senha",
      profileConfirmPasswordPlaceholder: "Repita a nova senha",
      profileSavePassword: "Salvar nova senha",
      profilePasswordRequired: "Preencha a senha atual, a nova senha e a confirmação.",
      profilePasswordMinLength: "A nova senha deve ter pelo menos 6 caracteres.",
      profilePasswordMismatch: "A nova senha e a confirmação não coincidem.",
      profilePasswordSuccess: "Senha alterada com sucesso!",
      profilePasswordWrongCurrent: "A senha atual está incorreta.",
      profilePasswordError: "Não foi possível alterar a senha.",
      forgotPasswordLink: "Esqueci minha senha?",
      forgotModalTitle: "Recuperação de Senha",
      forgotModalDesc: "Por segurança, a redefinição de senha é realizada pela coordenação do campus.",
      forgotModalCloseAria: "Fechar janela de recuperação de senha",
      forgotModalInstructions: "Entre em contato com o Coordenador de Laboratórios (IFPI — Campus Angical) e informe seu e-mail institucional para que uma nova senha temporária seja definida. Após acessar o sistema, você poderá alterá-la no menu Perfil.",
      forgotEmailLabel: "Seu e-mail institucional",
      forgotSubmitBtn: "Ver orientações",
      forgotEmailGuidanceWithEmail: "Solicite ao Coordenador de Laboratórios a redefinição de senha para o e-mail {email}. Após a redefinição, acesse com a senha temporária e altere-a no menu Perfil.",
      forgotEmailGuidanceNoEmail: "Procure o Coordenador de Laboratórios do campus informando seu nome e e-mail institucional cadastrado para receber uma senha temporária.",
      usersResetPassBtn: "Redefinir senha",
      resetPassModalTitle: "Redefinir Senha do Usuário",
      resetPassModalDesc: "Defina uma senha temporária para que o usuário volte a acessar o sistema.",
      resetPassModalCloseAria: "Fechar janela de redefinição de senha",
      resetPassContextAria: "Usuário selecionado para redefinição",
      resetPassUserLabel: "Usuário",
      resetPassFieldLabel: "Nova senha temporária",
      resetPassSubmitBtn: "Redefinir senha",
      resetPassErrMin: "Informe uma senha temporária com pelo menos 6 caracteres.",
      resetPassError: "Não foi possível redefinir a senha do usuário.",
      resetPassSuccessToast: "Senha temporária redefinida para {name}."
    },
    en: {
      pageTitle: "IFPI — Campus Angical | Laboratory Schedule Reservation System",
      skipLink: "Skip to main content",
      loginHeroSys: "Laboratory Booking",
      loginHeroHeadline: "Simple management for laboratories.",
      loginHeroBody: "Check available time slots, request bookings by shift, and track authorizations in one place.",
      loginHeroHours: "Service hours: 07:00 to 22:00",
      loginTitle: "System access",
      loginSubtitle: "Use your institutional email to continue.",
      authTabsAria: "Access type",
      authTabLogin: "Sign in",
      authTabRegister: "Create account",
      authLabelName: "Full name",
      authPlaceholderName: "e.g., Prof. Maria Souza",
      authLabelEmail: "Email",
      authPlaceholderEmail: "name@ifpi.edu.br",
      authLabelPassword: "Password",
      authPlaceholderPassword: "Your password",
      authBtnLogin: "Sign in",
      authBtnRegister: "Sign up",
      authErrRequired: "Please fill in all required fields.",
      authErrGeneric: "Could not authenticate.",
      authErrConnection: "Server connection error.",
      authToastRegister: "Account created! {name} ({role}).",
      authToastWelcome: "Welcome, {name} ({role}).",
      appTitle: "Laboratory Schedule Reservation System",
      appSubtitle: "Daily laboratory schedule lookup and booking (07:00 to 22:00)",
      a11yFontGroupAria: "Accessibility: font size",
      btnFontDecreaseAria: "Decrease font size",
      btnFontIncreaseAria: "Increase font size",
      profilePopoverAria: "User profile menu",
      profileChangePhoto: "Change photo",
      profileRemovePhoto: "Remove photo",
      profileLabelName: "Display name",
      profilePlaceholderName: "Your name",
      profileSaveName: "Save",
      profileLogout: "Sign out",
      langGroupAria: "Select language",
      themeGroupAria: "Visual theme",
      btnHighContrastAria: "Toggle high contrast theme",
      btnThemeLabel: "High Contrast",
      selectorHeading: "Select a laboratory to view its schedule",
      labTablistAria: "Available laboratories",
      btnNewLab: "+ New Laboratory",
      btnNewLabAria: "Add new laboratory",
      btnEditLab: "Edit",
      btnEditLabAria: "Edit selected laboratory",
      editLabBtnAria: "Edit {name}",
      btnDeleteLab: "Delete Laboratory",
      btnDeleteLabAria: "Delete selected laboratory",
      deleteLabBtnAria: "Delete {name}",
      btnUsers: "Users",
      btnUsersAria: "Manage system users",
      btnPrintAria: "Print daily schedule or save as PDF",
      btnPrintLabel: "Print Schedule",
      statusFiltersAria: "Filter slots by status",
      filterAll: "All",
      filterAvailable: "Available",
      filterPending: "Pending",
      filterReserved: "Reserved",
      weekNavAria: "Select day of the week",
      weekDaysListAria: "Weekdays from Monday to Saturday",
      dateStepControlsAria: "Quick day navigation",
      btnPrevDay: "< Previous day",
      btnPrevDayAria: "Go to previous day",
      btnToday: "Today",
      btnTodayAria: "Return to today's date",
      btnNextDay: "Next day >",
      btnNextDayAria: "Go to next day",
      otherDateLabel: "Other date:",
      inputDateAgendaAria: "Choose another date on the calendar",
      shiftTabsBarAria: "Filter by shift",
      shiftTablistAria: "Daily shifts",
      shiftMorning: "Morning",
      shiftAfternoon: "Afternoon",
      shiftEvening: "Evening",
      btnCloseConflictAria: "Close conflict alert",
      reserveModalTitle: "Register Time Slot Reservation",
      reserveModalDesc: "Fill in the required fields to submit the reservation request.",
      reserveModalCloseAria: "Close reservation dialog",
      reserveSummaryAria: "Selected time slot summary",
      labelLab: "Laboratory",
      labelTime: "Time slot",
      reserveFieldProfessor: "Professor Name",
      reservePlaceholderProfessor: "e.g., Prof. João Silva",
      reserveFieldSubject: "Course / Subject",
      reservePlaceholderSubject: "e.g., Web Programming",
      reserveFieldActivity: "Activity Description",
      optionalTag: "(optional)",
      reservePlaceholderActivity: "e.g., Practical class, Exam",
      editSlotLabel: "Reservation Time Slot",
      reserveDateRangeTitle: "Repeat across multiple days (optional):",
      reserveStartDate: "Start date",
      reserveEndDate: "End date",
      reserveDateRangeHint: "For a single day, keep the end date equal to the start date.",
      reserveMultiSlotTitle: "Also reserve in this shift (optional):",
      btnCancel: "Cancel",
      btnConfirmReservation: "Confirm Reservation",
      editReserveModalTitle: "Edit Time Slot Reservation",
      editReserveModalDesc: "Update the course, time slot, or activity description.",
      btnSaveChanges: "Save Changes",
      btnEditReserve: "Edit",
      editLabTitle: "Edit Laboratory",
      editLabDesc: "Update the name or details of the selected laboratory.",
      editLabCloseAria: "Close edit laboratory dialog",
      editLabCampusLabel: "Campus / Location",
      editLabCampusPlaceholder: "e.g., IFPI — Campus Angical",
      toastLabUpdated: "Laboratory \"{name}\" updated successfully!",
      errEditLab: "Error updating laboratory.",
      usersModalTitle: "Manage Users",
      usersModalDesc: "Promote professors to coordinators or demote access permissions.",
      usersModalCloseAria: "Close users dialog",
      btnClose: "Close",
      usersLoading: "Loading users list...",
      usersEmpty: "No users registered.",
      usersLoadError: "Could not load users.",
      usersRoleUpdateError: "Could not update user role.",
      usersSelfBadge: "Your account",
      usersCreatedAt: "Joined on {date}",
      usersPromoteBtn: "Promote to Coordinator",
      usersDemoteBtn: "Demote to Professor",
      usersRoleUpdatedToast: "{name}'s role changed to {role}.",
      deleteLabTitle: "Delete Laboratory",
      deleteLabDesc: "Are you sure you want to delete this laboratory? All linked reservations will also be removed.",
      deleteLabCloseAria: "Close delete laboratory dialog",
      deleteLabContextAria: "Laboratory selected for deletion",
      btnKeepLab: "Keep Laboratory",
      btnConfirmDelete: "Confirm Deletion",
      cancelModalTitle: "Confirm Cancellation",
      cancelModalDesc: "Are you sure you want to cancel this reservation? The time slot will become available again.",
      cancelModalCloseAria: "Close cancellation confirmation dialog",
      cancelModalContextAria: "Reservation details selected for cancellation",
      labelResponsibleProf: "Responsible Professor",
      btnKeepReservation: "Keep Reservation",
      btnConfirmCancellation: "Confirm Cancellation",
      newLabTitle: "New Laboratory",
      newLabDesc: "Enter the name of the new laboratory to add it to the schedule.",
      newLabCloseAria: "Close new laboratory dialog",
      newLabFieldName: "Laboratory Name",
      newLabPlaceholderName: "e.g., Lab 05 - Networking",
      btnSaveLab: "Save Laboratory",
      footerInfo: "IFPI — Campus Angical • Daily laboratory occupancy schedule (07:00 to 22:00).",
      weekDaysShort: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      sundayTitle: "Sunday has no booking hours.",
      sundayDetail: "Please select a date from Monday to Saturday.",
      dateChangedAnnounce: "Date changed to {date}. {summary}",
      apiConnectErrTitle: "Could not connect to the API server.",
      apiConnectErrDetail: "Please wait a few seconds (the free server may be waking up) or verify that the API and database are running.",
      emptyLabsTitle: "No laboratories registered",
      emptyLabsDescCoord: "There are no laboratories registered yet. Click \"+ New Laboratory\" to add the first laboratory.",
      emptyLabsDescProf: "There are no laboratories registered for lookup or booking yet.",
      emptyLabsAnnouncement: "No laboratories registered.",
      scheduleTitlePattern: "{name} — Daily Schedule",
      emptyFilterShift: "No slots in this shift match the selected filter.",
      availSingular: "1 available slot",
      availPlural: "{count} available slots",
      pendSingular: "1 pending authorization",
      pendPlural: "{count} pending authorization",
      resSingular: "1 reserved",
      resPlural: "{count} reserved",
      summaryAnnouncementPattern: "Showing schedule for {labName}: {avail}, {pend}, and {res}.",
      statusAvailable: "Available",
      statusPending: "Pending Authorization",
      statusReserved: "Reserved",
      slotFreeNote: "Time slot available for booking.",
      slotSubjectLabel: "Course / Subject",
      slotSubjectMissing: "Not specified",
      slotProfLabel: "Responsible Professor",
      slotProfMissing: "Not assigned",
      slotProfMissingCancel: "Not specified",
      slotActivityLabel: "Class Activity",
      btnReserveAria: "Reserve {time} ({period}) in {lab}",
      btnReserveLabel: "Reserve Slot",
      btnAuthorize: "Authorize",
      btnReject: "Reject",
      btnCancelReserve: "Cancel Reservation",
      conflictMain: "Conflict detected: this laboratory already has a pending request or is reserved at this time slot.",
      toastCloseAria: "Close notification",
      errReserveGeneric: "Could not register the reservation.",
      errNetwork: "Server connection error. Please wait a few seconds and try again.",
      errProfRequired: "Enter the responsible professor's name.",
      errSubjectRequired: "Enter the class course or subject.",
      conflictServerDetail: "Slot blocked by server (HTTP 409): {lab} ({time}).",
      toastReserveOne: "Request submitted: {lab} ({time}) — {subject}, {prof}. Status: Pending Authorization.",
      toastReserveMany: "{count} requests submitted for {lab} — {subject}, {prof}. Status: Pending Authorization.",
      errDeleteReserve: "Error deleting reservation on server.",
      toastCancelSuccess: "Reservation cancelled: {lab} ({time}) is now available.",
      errCancelReserve: "Could not cancel the reservation.",
      errApproveReserve: "Error approving request.",
      toastApproveSuccess: "Request authorized: {lab} ({time}) — {subject}, {prof}. Status: Reserved.",
      errAuthorize: "Could not authorize the request.",
      toastRejectSuccess: "Request rejected: {lab} ({time}) returned to Available.",
      errReject: "Could not reject the request.",
      errLabNameRequired: "Enter the laboratory name.",
      errSaveLab: "Error saving laboratory.",
      errApiConnection: "API connection error.",
      toastLabAdded: "Laboratory \"{name}\" added successfully!",
      errDeleteLab: "Could not delete the laboratory.",
      toastLabDeleted: "Laboratory \"{name}\" deleted successfully.",
      fontScaleAnnounce: "Font size adjusted to {scale}%.",
      fontMaxAnnounce: "Maximum font size already reached ({max}%).",
      fontMinAnnounce: "Minimum font size already reached ({min}%).",
      hcOn: "High contrast mode enabled.",
      hcOff: "High contrast mode disabled.",
      filterAppliedAnnounce: "Filter applied: {label}.",
      shiftShowingPrefix: "Showing ",
      langChangedAnnounce: "Language changed to English.",
      userFallbackName: "User",
      roleCoord: "Coordinator",
      roleProf: "Professor",
      profileNameUpdated: "Display name updated to {name}.",
      profilePhotoUpdated: "Profile photo updated.",
      profilePhotoError: "Could not load the selected image.",
      profilePhotoRemoved: "Profile photo removed.",
      profileUpdateError: "Could not save profile changes.",
      errDateRangeOrder: "End date must be equal to or after start date.",
      errEditReserve: "Could not update the reservation.",
      toastEditReserveSuccess: "Reservation updated successfully: {lab} ({time}).",
      profilePasswordSectionTitle: "Change password",
      profileCurrentPasswordLabel: "Current password",
      profileCurrentPasswordPlaceholder: "Enter your current password",
      profileNewPasswordLabel: "New password",
      profileNewPasswordPlaceholder: "At least 6 characters",
      profileConfirmPasswordLabel: "Confirm new password",
      profileConfirmPasswordPlaceholder: "Repeat new password",
      profileSavePassword: "Save new password",
      profilePasswordRequired: "Fill in current password, new password, and confirmation.",
      profilePasswordMinLength: "New password must be at least 6 characters long.",
      profilePasswordMismatch: "New password and confirmation do not match.",
      profilePasswordSuccess: "Password changed successfully!",
      profilePasswordWrongCurrent: "Current password is incorrect.",
      profilePasswordError: "Could not change password.",
      forgotPasswordLink: "Forgot my password?",
      forgotModalTitle: "Password Recovery",
      forgotModalDesc: "For security, password resets are handled by campus coordination.",
      forgotModalCloseAria: "Close password recovery dialog",
      forgotModalInstructions: "Please contact the Laboratory Coordinator (IFPI — Campus Angical) and provide your institutional email so a temporary password can be set. Once signed in, you can change it in the Profile menu.",
      forgotEmailLabel: "Your institutional email",
      forgotSubmitBtn: "View instructions",
      forgotEmailGuidanceWithEmail: "Ask the Laboratory Coordinator to reset the password for {email}. After the reset, sign in with the temporary password and update it in the Profile menu.",
      forgotEmailGuidanceNoEmail: "Contact the campus Laboratory Coordinator with your name and registered institutional email to receive a temporary password.",
      usersResetPassBtn: "Reset password",
      resetPassModalTitle: "Reset User Password",
      resetPassModalDesc: "Set a temporary password so the user can sign in again.",
      resetPassModalCloseAria: "Close password reset dialog",
      resetPassContextAria: "User selected for password reset",
      resetPassUserLabel: "User",
      resetPassFieldLabel: "New temporary password",
      resetPassSubmitBtn: "Reset password",
      resetPassErrMin: "Enter a temporary password with at least 6 characters.",
      resetPassError: "Could not reset the user's password.",
      resetPassSuccessToast: "Temporary password reset for {name}."
    }
  };

  function getLangPack() {
    return currentLang === "en" ? I18N.en : I18N["pt-BR"];
  }

  function t(key, vars) {
    const pack = getLangPack();
    const fallback = I18N["pt-BR"][key];
    let text = pack[key] !== undefined ? pack[key] : fallback !== undefined ? fallback : key;
    if (vars && typeof text === "string") {
      Object.keys(vars).forEach(function (k) {
        text = text.split("{" + k + "}").join(String(vars[k]));
      });
    }
    return text;
  }

  function getDateLocale() {
    return currentLang === "en" ? "en-US" : "pt-BR";
  }

  function getSlotPeriodText(slotDef) {
    if (!slotDef) return "";
    return currentLang === "en" && slotDef.periodEn ? slotDef.periodEn : slotDef.period;
  }

  // Estado da aplicação
  let labsData = [];
  let activeLabId = "";
  let activeProfile = "professor";
  let authMode = "login";
  let currentUser = null;
  let activeStatusFilter = "todos";
  let activeShiftFilter = "manha";
  let currentLang = "pt-BR";
  let selectedDate = getTodayDateString();
  let currentFontScale = FONT_LIMITS.defaultScale;
  let isHighContrast = false;
  let pendingReservation = null;
  let pendingCancellation = null;
  let lastFocusedTrigger = null;
  let lastFocusedCancelTrigger = null;
  let toastTimerId = null;
  let isRequestInFlight = false;
  let cachedUsers = [];

  // Referências DOM
  const dom = {
    html: document.documentElement,
    tablist: document.getElementById("lab-tablist"),
    labAdminActions: document.getElementById("lab-admin-actions"),
    btnNewLab: document.getElementById("btn-novo-lab"),
    btnEditLab: document.getElementById("btn-editar-lab"),
    btnDeleteLab: document.getElementById("btn-excluir-lab"),
    btnUsers: document.getElementById("btn-usuarios"),
    editLabDialog: document.getElementById("modal-editar-lab"),
    editLabForm: document.getElementById("form-editar-lab"),
    inputEditLabName: document.getElementById("input-editar-nome-lab"),
    inputEditLabCampus: document.getElementById("input-editar-campus-lab"),
    errorEditLabName: document.getElementById("erro-editar-nome-lab"),
    btnCloseEditLab: document.getElementById("btn-fechar-editar-lab"),
    btnCancelEditLab: document.getElementById("btn-cancelar-editar-lab"),
    usersDialog: document.getElementById("modal-usuarios"),
    usersListContainer: document.getElementById("users-list-container"),
    usersFeedback: document.getElementById("users-feedback"),
    btnCloseUsers: document.getElementById("btn-fechar-usuarios"),
    btnCloseUsersFooter: document.getElementById("btn-fechar-usuarios-footer"),
    newLabDialog: document.getElementById("modal-novo-lab"),
    newLabForm: document.getElementById("form-novo-lab"),
    inputLabName: document.getElementById("input-nome-lab"),
    errorLabName: document.getElementById("erro-nome-lab"),
    btnCloseNewLab: document.getElementById("btn-fechar-novo-lab"),
    btnCancelNewLab: document.getElementById("btn-cancelar-novo-lab"),
    deleteLabDialog: document.getElementById("modal-excluir-lab"),
    deleteLabName: document.getElementById("delete-lab-nome"),
    btnCloseDeleteLab: document.getElementById("btn-fechar-excluir-lab"),
    btnKeepLab: document.getElementById("btn-manter-lab"),
    btnConfirmDeleteLab: document.getElementById("btn-confirmar-exclusao-lab"),
    schedulePanel: document.getElementById("painel-agenda"),
    scheduleTitle: document.getElementById("titulo-agenda"),
    scheduleDate: document.getElementById("data-agenda"),
    btnPrintSchedule: document.getElementById("btn-imprimir-agenda"),
    weekDaysList: document.getElementById("week-days-list"),
    btnPrevDay: document.getElementById("btn-prev-day"),
    btnToday: document.getElementById("btn-today"),
    btnNextDay: document.getElementById("btn-next-day"),
    inputDateAgenda: document.getElementById("input-data-agenda"),
    countTodos: document.getElementById("count-todos"),
    countAvail: document.getElementById("count-avail"),
    countPend: document.getElementById("count-pend"),
    countRes: document.getElementById("count-res"),
    scheduleShifts: document.getElementById("grade-horaria-turnos"),
    conflictAlert: document.getElementById("conflict-alert"),
    conflictAlertLive: document.getElementById("conflict-alert-live"),
    conflictAlertMsg: document.getElementById("conflict-alert-msg"),
    conflictAlertDetail: document.getElementById("conflict-alert-detail"),
    btnCloseConflictAlert: document.getElementById("btn-fechar-conflito"),
    liveFeedback: document.getElementById("live-feedback"),
    toastRegion: document.getElementById("toast-region"),
    reserveDialog: document.getElementById("modal-reserva"),
    reserveModalTitle: document.getElementById("modal-reserva-titulo"),
    reserveModalDesc: document.getElementById("modal-reserva-desc"),
    modalLabName: document.getElementById("modal-lab-nome"),
    modalSlotTime: document.getElementById("modal-slot-horario"),
    reserveForm: document.getElementById("form-reserva"),
    inputProfessor: document.getElementById("input-professor"),
    inputSubject: document.getElementById("input-disciplina"),
    editSlotGroup: document.getElementById("edit-slot-group"),
    inputEditSlot: document.getElementById("input-edit-slot"),
    inputActivity: document.getElementById("input-atividade"),
    dateRangeGroup: document.getElementById("date-range-group"),
    inputStartDate: document.getElementById("input-data-inicio"),
    inputEndDate: document.getElementById("input-data-fim"),
    multiSlotGroup: document.getElementById("multi-slot-group"),
    multiSlotList: document.getElementById("multi-slot-list"),
    errorProfessor: document.getElementById("erro-professor"),
    errorSubject: document.getElementById("erro-disciplina"),
    btnCloseModal: document.getElementById("btn-fechar-modal"),
    btnCancelModal: document.getElementById("btn-cancelar-reserva"),
    btnSubmitReserve: document.getElementById("btn-confirmar-reserva"),
    cancelDialog: document.getElementById("modal-cancelamento"),
    cancelLabName: document.getElementById("cancel-lab-nome"),
    cancelSlotTime: document.getElementById("cancel-slot-horario"),
    cancelSubject: document.getElementById("cancel-slot-disciplina"),
    cancelProfessor: document.getElementById("cancel-slot-professor"),
    btnCloseCancelModal: document.getElementById("btn-fechar-cancelamento"),
    btnKeepReservation: document.getElementById("btn-manter-reserva"),
    btnConfirmCancellation: document.getElementById("btn-confirmar-cancelamento"),
    btnFontDecrease: document.getElementById("btn-font-decrease"),
    btnFontIncrease: document.getElementById("btn-font-increase"),
    fontScaleIndicator: document.getElementById("font-scale-indicator"),
    btnHighContrast: document.getElementById("btn-high-contrast"),
    labelThemeBtn: document.getElementById("label-theme-btn"),
    btnLangPt: document.getElementById("btn-lang-pt"),
    btnLangEn: document.getElementById("btn-lang-en"),
    btnProfileMenu: document.getElementById("btn-profile-menu"),
    profilePopover: document.getElementById("profile-popover"),
    headerAvatar: document.getElementById("header-avatar"),
    popoverAvatar: document.getElementById("popover-avatar"),
    profileDisplayName: document.getElementById("profile-display-name"),
    profileDisplayEmail: document.getElementById("profile-display-email"),
    profileDisplayRole: document.getElementById("profile-display-role"),
    inputProfilePhoto: document.getElementById("input-profile-photo"),
    btnRemovePhoto: document.getElementById("btn-remove-photo"),
    formProfileName: document.getElementById("form-profile-name"),
    inputProfileName: document.getElementById("input-profile-name"),
    labelChangePhoto: document.getElementById("label-change-photo"),
    labelProfileName: document.getElementById("label-profile-name"),
    btnSaveProfileName: document.getElementById("btn-save-profile-name"),
    btnTogglePasswordSection: document.getElementById("btn-toggle-password-section"),
    formProfilePassword: document.getElementById("form-profile-password"),
    inputCurrentPassword: document.getElementById("input-current-password"),
    inputNewPassword: document.getElementById("input-new-password"),
    inputConfirmPassword: document.getElementById("input-confirm-password"),
    profilePasswordFeedback: document.getElementById("profile-password-feedback"),
    btnSavePassword: document.getElementById("btn-save-password"),
    labelBtnLogout: document.getElementById("label-btn-logout"),
    shiftTablist: document.getElementById("shift-tablist"),
    shiftTabButtons: document.querySelectorAll("[data-shift-tab]"),
    statusFilterButtons: document.querySelectorAll("[data-status-filter]"),
    userBadge: document.getElementById("user-badge"),
    btnSair: document.getElementById("btn-sair"),
    authForm: document.getElementById("form-auth"),
    tabAuthLogin: document.getElementById("tab-auth-login"),
    tabAuthRegister: document.getElementById("tab-auth-register"),
    authFieldNome: document.getElementById("auth-field-nome"),
    inputAuthNome: document.getElementById("input-auth-nome"),
    inputAuthEmail: document.getElementById("input-auth-email"),
    inputAuthSenha: document.getElementById("input-auth-senha"),
    forgotPasswordRow: document.getElementById("forgot-password-row"),
    btnForgotPassword: document.getElementById("btn-forgot-password"),
    forgotDialog: document.getElementById("modal-esqueci-senha"),
    btnCloseForgotModal: document.getElementById("btn-fechar-esqueci-senha"),
    btnCancelForgotModal: document.getElementById("btn-cancelar-esqueci-senha"),
    forgotForm: document.getElementById("form-esqueci-senha"),
    inputForgotEmail: document.getElementById("input-forgot-email"),
    forgotFeedback: document.getElementById("forgot-feedback"),
    resetPassDialog: document.getElementById("modal-resetar-senha"),
    btnCloseResetPass: document.getElementById("btn-fechar-resetar-senha"),
    btnCancelResetPass: document.getElementById("btn-cancelar-resetar-senha"),
    resetUserName: document.getElementById("reset-user-name"),
    resetUserEmail: document.getElementById("reset-user-email"),
    resetPassForm: document.getElementById("form-resetar-senha"),
    inputResetNewPassword: document.getElementById("input-reset-new-password"),
    errorResetNewPassword: document.getElementById("erro-reset-new-password"),
    errorAuth: document.getElementById("erro-auth"),
    btnSubmitAuth: document.getElementById("btn-submit-auth")
  };

  const SVG_NS = "http://www.w3.org/2000/svg";

  // Utilitários de armazenamento seguro
  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_err) {
      // Mantém funcionamento em memória caso localStorage esteja bloqueado
    }
  }

  function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function formatDateToIso(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function parseIsoDateLocal(isoStr) {
    const parts = isoStr.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function getMondayOfWeek(dateObj) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function renderWeekStrip() {
    if (!dom.weekDaysList) return;
    dom.weekDaysList.innerHTML = "";

    const dayLabels = t("weekDaysShort");
    const baseDate = parseIsoDateLocal(selectedDate);
    const monday = getMondayOfWeek(baseDate);

    dayLabels.forEach(function (label, index) {
      const current = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + index
      );
      const iso = formatDateToIso(current);
      const isSelected = iso === selectedDate;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "week-day-btn";
      btn.dataset.date = iso;
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.setAttribute(
        "aria-label",
        current.toLocaleDateString(getDateLocale(), {
          weekday: "long",
          day: "numeric",
          month: "long"
        })
      );

      const nameSpan = document.createElement("span");
      nameSpan.className = "week-day-btn__name";
      nameSpan.textContent = label;

      const numSpan = document.createElement("span");
      numSpan.className = "week-day-btn__num";
      numSpan.textContent = String(current.getDate()).padStart(2, "0");

      btn.appendChild(nameSpan);
      btn.appendChild(numSpan);

      btn.addEventListener("click", function () {
        selectDate(iso);
      });

      dom.weekDaysList.appendChild(btn);
    });

    if (dom.inputDateAgenda) {
      dom.inputDateAgenda.value = selectedDate;
    }
    if (dom.btnToday) {
      dom.btnToday.setAttribute("aria-pressed", String(selectedDate === getTodayDateString()));
    }
  }

  function stepDate(deltaDays) {
    const step = deltaDays >= 0 ? 1 : -1;
    const nextDate = parseIsoDateLocal(selectedDate);
    nextDate.setDate(nextDate.getDate() + step);
    while (nextDate.getDay() === 0) {
      nextDate.setDate(nextDate.getDate() + step);
    }
    selectDate(formatDateToIso(nextDate));
  }

  async function selectDate(isoDate) {
    if (!isoDate || isoDate === selectedDate) return;

    const chosen = parseIsoDateLocal(isoDate);
    if (chosen.getDay() === 0) {
      showAlertBanner(
        t("sundayTitle"),
        t("sundayDetail"),
        false
      );
      if (dom.inputDateAgenda) dom.inputDateAgenda.value = selectedDate;
      return;
    }

    selectedDate = isoDate;
    hideConflictAlert();
    renderWeekStrip();
    await loadScheduleFromApi();
    const summary = renderSchedule();
    announce(
      t("dateChangedAnnounce", {
        date: chosen.toLocaleDateString(getDateLocale()),
        summary: formatLabSummaryAnnouncement(summary)
      })
    );
  }

  function getAllSlotDefinitions() {
    const list = [];
    SHIFTS.forEach(function (shift) {
      shift.slots.forEach(function (slot) {
        list.push(slot);
      });
    });
    return list;
  }

  function buildLabsMatrix(laboratorios, reservas) {
    const labList = Array.isArray(laboratorios)
      ? laboratorios.map(function (lab) {
          return {
            dbId: lab.id,
            id: lab.codigo || "lab-" + lab.id,
            name: lab.nome,
            campus: lab.campus || ""
          };
        })
      : [];

    const allSlots = getAllSlotDefinitions();
    const reservationList = Array.isArray(reservas) ? reservas : [];

    return labList.map(function (labMeta) {
      const slots = allSlots.map(function (slotDef) {
        const match = reservationList.find(function (item) {
          return (
            Number(item.laboratorio_id) === Number(labMeta.dbId) &&
            item.horario_slot === slotDef.id
          );
        });

        if (match) {
          return {
            reservaId: match.id,
            slotId: slotDef.id,
            status: match.status,
            subject: match.disciplina || "",
            activity: match.descricao_atividade || match.atividade || "",
            professor: match.professor || ""
          };
        }

        return {
          reservaId: null,
          slotId: slotDef.id,
          status: "Disponível",
          subject: "",
          activity: "",
          professor: ""
        };
      });

      return {
        dbId: labMeta.dbId,
        id: labMeta.id,
        name: labMeta.name,
        campus: labMeta.campus,
        slots: slots
      };
    });
  }

  async function loadScheduleFromApi() {
    const url = API_BASE_URL + "?data=" + encodeURIComponent(selectedDate);
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      const payload = await response.json();
      labsData = buildLabsMatrix(payload.laboratorios, payload.reservas);

      if (labsData.length === 0) {
        activeLabId = "";
      } else if (
        !labsData.some(function (lab) {
          return lab.id === activeLabId;
        })
      ) {
        activeLabId = labsData[0].id;
      }

      return true;
    } catch (_err) {
      if (labsData.length === 0) {
        labsData = [];
        activeLabId = "";
      }
      showAlertBanner(
        t("apiConnectErrTitle"),
        t("apiConnectErrDetail"),
        false
      );
      return false;
    }
  }

  function announce(message) {
    dom.liveFeedback.textContent = "";
    window.requestAnimationFrame(function () {
      dom.liveFeedback.textContent = message;
    });
  }

  function formatLabSummaryAnnouncement(summary, prefix) {
    if (!summary || !summary.labName) {
      return (prefix ? prefix + " " : "") + t("emptyLabsAnnouncement");
    }
    const availLabel =
      summary.availableCount === 1
        ? t("availSingular")
        : t("availPlural", { count: summary.availableCount });
    const pendLabel =
      summary.pendingCount === 1
        ? t("pendSingular")
        : t("pendPlural", { count: summary.pendingCount });
    const resLabel =
      summary.reservedCount === 1
        ? t("resSingular")
        : t("resPlural", { count: summary.reservedCount });
    return (
      (prefix ? prefix + " " : "") +
      t("summaryAnnouncementPattern", {
        labName: summary.labName,
        avail: availLabel,
        pend: pendLabel,
        res: resLabel
      })
    );
  }

  function showAlertBanner(mainMsg, detailText, shouldFocusAlert) {
    dom.conflictAlertMsg.textContent = "";
    dom.conflictAlertDetail.textContent = "";
    dom.conflictAlert.hidden = false;

    window.requestAnimationFrame(function () {
      dom.conflictAlertMsg.textContent = mainMsg;
      dom.conflictAlertDetail.textContent = detailText || "";
      if (shouldFocusAlert) {
        dom.conflictAlert.focus();
      }
    });
  }

  function showConflictAlert(detailText, shouldFocusAlert) {
    showAlertBanner(
      t("conflictMain"),
      detailText,
      shouldFocusAlert
    );
  }

  function hideConflictAlert() {
    dom.conflictAlert.hidden = true;
    dom.conflictAlertMsg.textContent = "";
    dom.conflictAlertDetail.textContent = "";
  }

  function showToast(message, variant) {
    if (toastTimerId) {
      window.clearTimeout(toastTimerId);
      toastTimerId = null;
    }

    dom.toastRegion.innerHTML = "";

    const isNeutral = variant === "neutral";
    const toast = document.createElement("div");
    toast.className = "toast-item" + (isNeutral ? " toast-item--neutral" : "");
    toast.setAttribute("role", "status");

    const iconWrap = document.createElement("span");
    iconWrap.className = "toast-item__icon";
    iconWrap.setAttribute("aria-hidden", "true");
    iconWrap.appendChild(isNeutral ? createAlertSvg() : createStatusSvg("Disponível"));

    const text = document.createElement("p");
    text.className = "toast-item__message";
    text.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-item__close";
    closeBtn.setAttribute("aria-label", t("toastCloseAria"));

    const closeSvg = createSvgElement(14, 14, 2.25);
    const closePath = document.createElementNS(SVG_NS, "path");
    closePath.setAttribute("d", "M18 6 6 18M6 6l12 12");
    closeSvg.appendChild(closePath);
    closeBtn.appendChild(closeSvg);

    closeBtn.addEventListener("click", function () {
      dom.toastRegion.innerHTML = "";
      if (toastTimerId) {
        window.clearTimeout(toastTimerId);
        toastTimerId = null;
      }
    });

    toast.appendChild(iconWrap);
    toast.appendChild(text);
    toast.appendChild(closeBtn);

    window.requestAnimationFrame(function () {
      dom.toastRegion.appendChild(toast);
    });

    toastTimerId = window.setTimeout(function () {
      dom.toastRegion.innerHTML = "";
      toastTimerId = null;
    }, 6000);
  }

  function createSvgElement(width, height, strokeWidth) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", String(strokeWidth));
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    return svg;
  }

  function createComputerSvg() {
    const svg = createSvgElement(18, 18, 2);
    const monitor = document.createElementNS(SVG_NS, "rect");
    monitor.setAttribute("x", "2");
    monitor.setAttribute("y", "3");
    monitor.setAttribute("width", "20");
    monitor.setAttribute("height", "14");
    monitor.setAttribute("rx", "2");

    const stand = document.createElementNS(SVG_NS, "path");
    stand.setAttribute("d", "M8 21h8M12 17v4");

    svg.appendChild(monitor);
    svg.appendChild(stand);
    return svg;
  }

  function createShiftSvg(shiftId) {
    const svg = createSvgElement(18, 18, 2);
    if (shiftId === "manha") {
      const sun = document.createElementNS(SVG_NS, "circle");
      sun.setAttribute("cx", "12");
      sun.setAttribute("cy", "12");
      sun.setAttribute("r", "4");
      const rays = document.createElementNS(SVG_NS, "path");
      rays.setAttribute(
        "d",
        "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
      );
      svg.appendChild(sun);
      svg.appendChild(rays);
    } else if (shiftId === "noite") {
      const moon = document.createElementNS(SVG_NS, "path");
      moon.setAttribute("d", "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z");
      svg.appendChild(moon);
    } else {
      const clock = document.createElementNS(SVG_NS, "circle");
      clock.setAttribute("cx", "12");
      clock.setAttribute("cy", "12");
      clock.setAttribute("r", "9");
      const hands = document.createElementNS(SVG_NS, "path");
      hands.setAttribute("d", "M12 7v5l3 2");
      svg.appendChild(clock);
      svg.appendChild(hands);
    }
    return svg;
  }

  function createCalendarPlusSvg() {
    const svg = createSvgElement(17, 17, 2);
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "3");
    rect.setAttribute("y", "4");
    rect.setAttribute("width", "18");
    rect.setAttribute("height", "18");
    rect.setAttribute("rx", "2");
    const hooks = document.createElementNS(SVG_NS, "path");
    hooks.setAttribute("d", "M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4");
    svg.appendChild(rect);
    svg.appendChild(hooks);
    return svg;
  }

  function createCalendarCancelSvg() {
    const svg = createSvgElement(17, 17, 2);
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "3");
    rect.setAttribute("y", "4");
    rect.setAttribute("width", "18");
    rect.setAttribute("height", "18");
    rect.setAttribute("rx", "2");
    const paths = document.createElementNS(SVG_NS, "path");
    paths.setAttribute("d", "M16 2v4M8 2v4M3 10h18M10 14l4 4M14 14l-4 4");
    svg.appendChild(rect);
    svg.appendChild(paths);
    return svg;
  }

  function createStatusSvg(status) {
    const svg = createSvgElement(15, 15, 2.25);
    if (status === "Disponível") {
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", "12");
      circle.setAttribute("cy", "12");
      circle.setAttribute("r", "9");
      const check = document.createElementNS(SVG_NS, "path");
      check.setAttribute("d", "m9 12 2 2 4-4");
      svg.appendChild(circle);
      svg.appendChild(check);
    } else if (status === "Pendente de Autorização") {
      const hourglass = document.createElementNS(SVG_NS, "path");
      hourglass.setAttribute(
        "d",
        "M5 2h14M5 22h14M7 2v4l5 6-5 6v4M17 2v4l-5 6 5 6v4"
      );
      svg.appendChild(hourglass);
    } else {
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", "4");
      rect.setAttribute("y", "11");
      rect.setAttribute("width", "16");
      rect.setAttribute("height", "10");
      rect.setAttribute("rx", "2");
      const shackle = document.createElementNS(SVG_NS, "path");
      shackle.setAttribute("d", "M8 11V7a4 4 0 0 1 8 0v4");
      svg.appendChild(rect);
      svg.appendChild(shackle);
    }
    return svg;
  }

  function renderLabTabs() {
    dom.tablist.innerHTML = "";
    dom.tablist.hidden = labsData.length === 0;
    labsData.forEach(function (lab) {
      const isSelected = lab.id === activeLabId;
      const tab = document.createElement("button");
      tab.type = "button";
      tab.id = "tab-" + lab.id;
      tab.className = "lab-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(isSelected));
      tab.setAttribute("aria-controls", "painel-agenda");
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
      tab.dataset.labId = lab.id;

      const iconWrap = document.createElement("span");
      iconWrap.className = "lab-tab__icon";
      iconWrap.setAttribute("aria-hidden", "true");
      iconWrap.appendChild(createComputerSvg());

      const label = document.createElement("span");
      label.className = "lab-tab__label";
      label.textContent = lab.name;

      tab.appendChild(iconWrap);
      tab.appendChild(label);

      tab.addEventListener("click", function () {
        selectLab(lab.id, false);
      });
      tab.addEventListener("keydown", handleTabKeydown);
      dom.tablist.appendChild(tab);
    });
  }

  function handleTabKeydown(event) {
    const tabs = Array.from(dom.tablist.querySelectorAll('[role="tab"]'));
    const currentIndex = tabs.indexOf(event.currentTarget);
    if (currentIndex === -1) return;

    let nextIndex = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = tabs[nextIndex];
      selectLab(targetTab.dataset.labId, true);
    }
  }

  function selectLab(labId, moveFocus) {
    if (activeLabId === labId) return;
    activeLabId = labId;
    hideConflictAlert();
    renderLabTabs();
    const summary = renderSchedule();
    if (moveFocus) {
      const activeTab = document.getElementById("tab-" + activeLabId);
      if (activeTab) activeTab.focus();
    }
    announce(formatLabSummaryAnnouncement(summary));
  }

  function normalizePersonName(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function isOwnReservation(entry) {
    if (!currentUser || !currentUser.nome || !entry || !entry.professor) {
      return false;
    }
    return normalizePersonName(entry.professor) === normalizePersonName(currentUser.nome);
  }

  function buildAuthHeaders(includeContentType) {
    const headers = {};
    if (includeContentType) {
      headers["Content-Type"] = "application/json";
    }
    if (currentUser && currentUser.id) {
      headers["x-user-id"] = String(currentUser.id);
    }
    if (currentUser && currentUser.email) {
      headers["x-user-email"] = currentUser.email;
    }
    if (currentUser && currentUser.perfil) {
      headers["x-user-perfil"] = currentUser.perfil;
    } else {
      headers["x-user-perfil"] = activeProfile;
    }
    if (currentUser && currentUser.nome) {
      headers["x-user-nome"] = encodeURIComponent(currentUser.nome);
    }
    return headers;
  }

  function createEditSvg() {
    const svg = createSvgElement(15, 15, 2);
    const base = document.createElementNS(SVG_NS, "path");
    base.setAttribute("d", "M12 20h9");
    const pen = document.createElementNS(SVG_NS, "path");
    pen.setAttribute("d", "M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z");
    svg.appendChild(base);
    svg.appendChild(pen);
    return svg;
  }

  function getStatusMeta(status) {
    if (status === "Disponível") {
      return {
        label: t("statusAvailable"),
        cardClass: "slot-card--available",
        badgeClass: "status-badge--available"
      };
    }
    if (status === "Pendente de Autorização") {
      return {
        label: t("statusPending"),
        cardClass: "slot-card--pending",
        badgeClass: "status-badge--pending"
      };
    }
    return {
      label: t("statusReserved"),
      cardClass: "slot-card--reserved",
      badgeClass: "status-badge--reserved"
    };
  }

  function createSlotCard(timeDef, entry, lab) {
    const isAvailable = entry.status === "Disponível";
    const statusMeta = getStatusMeta(entry.status);
    const periodLabel = getSlotPeriodText(timeDef);

    const li = document.createElement("li");
    li.className = "slot-card " + statusMeta.cardClass;
    li.dataset.slotId = timeDef.id;
    li.setAttribute("tabindex", "-1");

    const top = document.createElement("div");
    top.className = "slot-card__top";

    const timeGroup = document.createElement("div");
    timeGroup.className = "slot-time-group";

    const timeText = document.createElement("span");
    timeText.className = "slot-time";
    timeText.textContent = timeDef.time;

    const periodText = document.createElement("span");
    periodText.className = "slot-period";
    periodText.textContent = periodLabel;

    timeGroup.appendChild(timeText);
    timeGroup.appendChild(periodText);

    const badge = document.createElement("span");
    badge.className = "status-badge " + statusMeta.badgeClass;
    badge.appendChild(createStatusSvg(entry.status));

    const statusLabel = document.createElement("span");
    statusLabel.textContent = statusMeta.label;
    badge.appendChild(statusLabel);

    top.appendChild(timeGroup);
    top.appendChild(badge);

    if (isAvailable) {
      const freeNote = document.createElement("p");
      freeNote.className = "slot-free-note";
      freeNote.textContent = t("slotFreeNote");
      li.appendChild(top);
      li.appendChild(freeNote);
    } else {
      const details = document.createElement("dl");
      details.className = "slot-details";

      const subjectItem = document.createElement("div");
      subjectItem.className = "slot-detail-item";
      const subjectDt = document.createElement("dt");
      subjectDt.className = "slot-detail-label";
      subjectDt.textContent = t("slotSubjectLabel");
      const subjectDd = document.createElement("dd");
      subjectDd.className = "slot-detail-value";
      subjectDd.textContent = entry.subject || t("slotSubjectMissing");
      subjectItem.appendChild(subjectDt);
      subjectItem.appendChild(subjectDd);

      const profItem = document.createElement("div");
      profItem.className = "slot-detail-item";
      const profDt = document.createElement("dt");
      profDt.className = "slot-detail-label";
      profDt.textContent = t("slotProfLabel");
      const profDd = document.createElement("dd");
      profDd.className = "slot-detail-value";
      profDd.textContent = entry.professor || t("slotProfMissing");
      profItem.appendChild(profDt);
      profItem.appendChild(profDd);

      details.appendChild(subjectItem);
      details.appendChild(profItem);

      if (entry.activity) {
        const actItem = document.createElement("div");
        actItem.className = "slot-detail-item";
        const actDt = document.createElement("dt");
        actDt.className = "slot-detail-label";
        actDt.textContent = t("slotActivityLabel");
        const actDd = document.createElement("dd");
        actDd.className = "slot-detail-value";
        actDd.textContent = entry.activity;
        actItem.appendChild(actDt);
        actItem.appendChild(actDd);
        details.appendChild(actItem);
      }

      li.appendChild(top);
      li.appendChild(details);
    }

    let hasActionButtons = false;
    const actions = document.createElement("div");
    actions.className = "slot-card__actions";

    if (isAvailable) {
      const reserveBtn = document.createElement("button");
      reserveBtn.type = "button";
      reserveBtn.className = "btn-reserve";
      reserveBtn.setAttribute(
        "aria-label",
        t("btnReserveAria", {
          time: timeDef.time,
          period: periodLabel,
          lab: lab.name
        })
      );
      reserveBtn.appendChild(createCalendarPlusSvg());
      const btnLabel = document.createElement("span");
      btnLabel.textContent = t("btnReserveLabel");
      reserveBtn.appendChild(btnLabel);
      reserveBtn.addEventListener("click", function () {
        openReserveModal(lab, timeDef, reserveBtn);
      });
      actions.appendChild(reserveBtn);
      hasActionButtons = true;
    } else if (
      entry.status === "Pendente de Autorização" &&
      activeProfile === "coordenador"
    ) {
      const coordGroup = document.createElement("div");
      coordGroup.className = "coordinator-actions";

      const authorizeBtn = document.createElement("button");
      authorizeBtn.type = "button";
      authorizeBtn.className = "btn-authorize";
      authorizeBtn.appendChild(createStatusSvg("Disponível"));
      const authLabel = document.createElement("span");
      authLabel.textContent = t("btnAuthorize");
      authorizeBtn.appendChild(authLabel);
      authorizeBtn.addEventListener("click", function () {
        handleAuthorizeSlot(lab, timeDef, entry);
      });

      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn-reject";
      rejectBtn.appendChild(createCalendarCancelSvg());
      const rejectLabel = document.createElement("span");
      rejectLabel.textContent = t("btnReject");
      rejectBtn.appendChild(rejectLabel);
      rejectBtn.addEventListener("click", function () {
        handleRejectSlot(lab, timeDef, entry);
      });

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-edit-reserve btn-edit-reserve--full";
      editBtn.appendChild(createEditSvg());
      const editLabel = document.createElement("span");
      editLabel.textContent = t("btnEditReserve");
      editBtn.appendChild(editLabel);
      editBtn.addEventListener("click", function () {
        openReserveModal(lab, timeDef, editBtn, entry);
      });

      coordGroup.appendChild(authorizeBtn);
      coordGroup.appendChild(rejectBtn);
      coordGroup.appendChild(editBtn);
      actions.appendChild(coordGroup);
      hasActionButtons = true;
    } else if (activeProfile === "coordenador" || isOwnReservation(entry)) {
      const row = document.createElement("div");
      row.className = "slot-actions-row";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-edit-reserve";
      editBtn.appendChild(createEditSvg());
      const editLabel = document.createElement("span");
      editLabel.textContent = t("btnEditReserve");
      editBtn.appendChild(editLabel);
      editBtn.addEventListener("click", function () {
        openReserveModal(lab, timeDef, editBtn, entry);
      });

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn-cancel-reserve";
      cancelBtn.appendChild(createCalendarCancelSvg());
      const btnLabel = document.createElement("span");
      btnLabel.textContent = t("btnCancelReserve");
      cancelBtn.appendChild(btnLabel);
      cancelBtn.addEventListener("click", function () {
        openCancelModal(lab, timeDef, entry, cancelBtn);
      });

      row.appendChild(editBtn);
      row.appendChild(cancelBtn);
      actions.appendChild(row);
      hasActionButtons = true;
    }

    if (hasActionButtons) {
      li.appendChild(actions);
    }
    return li;
  }

  function renderSchedule() {
    if (dom.scheduleDate) {
      dom.scheduleDate.textContent = parseIsoDateLocal(selectedDate).toLocaleDateString(
        getDateLocale(),
        { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      );
    }

    const activeLab =
      labsData.find(function (lab) {
        return lab.id === activeLabId;
      }) || labsData[0];

    if (!activeLab) {
      dom.schedulePanel.removeAttribute("aria-labelledby");
      dom.scheduleTitle.textContent = t("emptyLabsTitle");
      if (dom.btnEditLab) {
        dom.btnEditLab.hidden = true;
        dom.btnEditLab.disabled = true;
      }
      if (dom.btnDeleteLab) {
        dom.btnDeleteLab.hidden = true;
        dom.btnDeleteLab.disabled = true;
      }
      if (dom.countTodos) dom.countTodos.textContent = "0";
      if (dom.countAvail) dom.countAvail.textContent = "0";
      if (dom.countPend) dom.countPend.textContent = "0";
      if (dom.countRes) dom.countRes.textContent = "0";

      dom.scheduleShifts.innerHTML = "";
      const emptyBox = document.createElement("div");
      emptyBox.className = "empty-labs-state";

      const iconWrap = document.createElement("span");
      iconWrap.className = "empty-labs-state__icon";
      iconWrap.setAttribute("aria-hidden", "true");
      iconWrap.appendChild(createComputerSvg());

      const heading = document.createElement("h3");
      heading.className = "empty-labs-state__title";
      heading.textContent = t("emptyLabsTitle");

      const desc = document.createElement("p");
      desc.className = "empty-labs-state__desc";
      desc.textContent =
        activeProfile === "coordenador" ? t("emptyLabsDescCoord") : t("emptyLabsDescProf");

      emptyBox.appendChild(iconWrap);
      emptyBox.appendChild(heading);
      emptyBox.appendChild(desc);

      if (activeProfile === "coordenador" && dom.newLabDialog) {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "btn-primary empty-labs-state__btn";
        addBtn.textContent = t("btnNewLab");
        addBtn.addEventListener("click", function () {
          dom.newLabDialog.showModal();
          if (dom.inputLabName) dom.inputLabName.focus();
        });
        emptyBox.appendChild(addBtn);
      }

      dom.scheduleShifts.appendChild(emptyBox);
      return {
        labName: "",
        availableCount: 0,
        pendingCount: 0,
        reservedCount: 0
      };
    }

    dom.schedulePanel.setAttribute("aria-labelledby", "tab-" + activeLab.id);
    dom.scheduleTitle.textContent = t("scheduleTitlePattern", { name: activeLab.name });
    if (dom.btnEditLab) {
      dom.btnEditLab.hidden = activeProfile !== "coordenador";
      dom.btnEditLab.setAttribute("aria-label", t("editLabBtnAria", { name: activeLab.name }));
      dom.btnEditLab.disabled = !activeLab.dbId || labsData.length === 0;
    }
    if (dom.btnDeleteLab) {
      dom.btnDeleteLab.hidden = activeProfile !== "coordenador";
      dom.btnDeleteLab.setAttribute("aria-label", t("deleteLabBtnAria", { name: activeLab.name }));
      dom.btnDeleteLab.disabled = !activeLab.dbId || labsData.length === 0;
    }

    let availableCount = 0;
    let pendingCount = 0;
    let reservedCount = 0;

    dom.scheduleShifts.innerHTML = "";

    const visibleShifts = SHIFTS.filter(function (shift) {
      return shift.id === activeShiftFilter;
    });
    const shiftsToRender = visibleShifts.length > 0 ? visibleShifts : [SHIFTS[0]];

    shiftsToRender.forEach(function (shift) {
      const shiftSection = document.createElement("section");
      const headingId = "turno-" + shift.id;
      shiftSection.className = "shift-group";
      shiftSection.setAttribute("aria-labelledby", headingId);

      const shiftHeader = document.createElement("div");
      shiftHeader.className = "shift-group__header";

      const shiftIcon = document.createElement("span");
      shiftIcon.className = "shift-group__icon";
      shiftIcon.setAttribute("aria-hidden", "true");
      shiftIcon.appendChild(createShiftSvg(shift.id));

      const shiftTitle = document.createElement("h3");
      shiftTitle.id = headingId;
      shiftTitle.className = "shift-group__title";
      shiftTitle.textContent = getShiftTitleText(shift);

      shiftHeader.appendChild(shiftIcon);
      shiftHeader.appendChild(shiftTitle);

      const grid = document.createElement("ul");
      grid.className = "cards-grid";

      let visibleInShift = 0;

      shift.slots.forEach(function (timeDef) {
        const entry =
          activeLab.slots.find(function (item) {
            return item.slotId === timeDef.id;
          }) || {
            slotId: timeDef.id,
            status: "Disponível",
            subject: "",
            activity: "",
            professor: ""
          };

        if (entry.status === "Disponível") availableCount += 1;
        else if (entry.status === "Pendente de Autorização") pendingCount += 1;
        else reservedCount += 1;

        if (activeStatusFilter === "todos" || entry.status === activeStatusFilter) {
          grid.appendChild(createSlotCard(timeDef, entry, activeLab));
          visibleInShift += 1;
        }
      });

      shiftSection.appendChild(shiftHeader);
      if (visibleInShift > 0) {
        shiftSection.appendChild(grid);
      } else {
        const emptyMsg = document.createElement("p");
        emptyMsg.className = "empty-filter-state";
        emptyMsg.textContent = t("emptyFilterShift");
        shiftSection.appendChild(emptyMsg);
      }
      dom.scheduleShifts.appendChild(shiftSection);
    });

    const totalCount = availableCount + pendingCount + reservedCount;
    if (dom.countTodos) dom.countTodos.textContent = String(totalCount);
    if (dom.countAvail) dom.countAvail.textContent = String(availableCount);
    if (dom.countPend) dom.countPend.textContent = String(pendingCount);
    if (dom.countRes) dom.countRes.textContent = String(reservedCount);

    return {
      labName: activeLab.name,
      availableCount: availableCount,
      pendingCount: pendingCount,
      reservedCount: reservedCount
    };
  }

  function createAlertSvg() {
    const svg = createSvgElement(15, 15, 2.25);
    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", "12");
    circle.setAttribute("cy", "12");
    circle.setAttribute("r", "9");
    const line = document.createElementNS(SVG_NS, "path");
    line.setAttribute("d", "M12 8v4M12 16h.01");
    svg.appendChild(circle);
    svg.appendChild(line);
    return svg;
  }

  function setFieldError(inputEl, errorEl, message) {
    errorEl.innerHTML = "";
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      errorEl.appendChild(createAlertSvg());
      const msgSpan = document.createElement("span");
      msgSpan.textContent = message;
      errorEl.appendChild(msgSpan);
      errorEl.classList.add("is-visible");
    } else {
      inputEl.setAttribute("aria-invalid", "false");
      errorEl.classList.remove("is-visible");
    }
  }

  function clearModalValidation() {
    setFieldError(dom.inputProfessor, dom.errorProfessor, "");
    setFieldError(dom.inputSubject, dom.errorSubject, "");
  }

  function populateEditSlotOptions(selectedSlotId) {
    if (!dom.inputEditSlot) return;
    dom.inputEditSlot.innerHTML = "";
    getAllSlotDefinitions().forEach(function (sl) {
      const opt = document.createElement("option");
      opt.value = sl.id;
      opt.textContent = sl.time + " (" + getSlotPeriodText(sl) + ")";
      if (sl.id === selectedSlotId) {
        opt.selected = true;
      }
      dom.inputEditSlot.appendChild(opt);
    });
  }

  function formatConflictDetails(conflicts) {
    if (!Array.isArray(conflicts) || conflicts.length === 0) return "";
    const allSlots = getAllSlotDefinitions();
    return conflicts
      .slice(0, 6)
      .map(function (c) {
        const def = allSlots.find(function (s) {
          return s.id === c.horario_slot;
        });
        const timeText = def ? def.time : c.horario_slot;
        const dateFormatted = c.data_reserva
          ? parseIsoDateLocal(c.data_reserva).toLocaleDateString(getDateLocale())
          : "";
        return (dateFormatted ? dateFormatted + " — " : "") + timeText;
      })
      .join(" | ");
  }

  function openReserveModal(lab, timeDef, triggerBtn, existingEntry) {
    const isEditMode = Boolean(existingEntry && existingEntry.reservaId);
    const periodLabel = getSlotPeriodText(timeDef);
    pendingReservation = {
      mode: isEditMode ? "edit" : "create",
      reservaId: isEditMode ? existingEntry.reservaId : null,
      labId: lab.id,
      labName: lab.name,
      slotId: timeDef.id,
      slotTime: timeDef.time,
      slotPeriod: periodLabel
    };
    lastFocusedTrigger = triggerBtn;

    dom.modalLabName.textContent = lab.name;
    dom.modalSlotTime.textContent = timeDef.time + " (" + periodLabel + ")";
    dom.reserveForm.reset();
    clearModalValidation();

    if (dom.reserveModalTitle) {
      dom.reserveModalTitle.textContent = t(isEditMode ? "editReserveModalTitle" : "reserveModalTitle");
    }
    if (dom.reserveModalDesc) {
      dom.reserveModalDesc.textContent = t(isEditMode ? "editReserveModalDesc" : "reserveModalDesc");
    }
    if (dom.btnSubmitReserve) {
      dom.btnSubmitReserve.textContent = t(isEditMode ? "btnSaveChanges" : "btnConfirmReservation");
    }

    if (isEditMode) {
      dom.inputProfessor.value = existingEntry.professor || "";
      dom.inputProfessor.readOnly = activeProfile !== "coordenador";
      dom.inputSubject.value = existingEntry.subject || "";
      if (dom.inputActivity) dom.inputActivity.value = existingEntry.activity || "";
      if (dom.editSlotGroup) {
        dom.editSlotGroup.hidden = false;
        populateEditSlotOptions(timeDef.id);
      }
      if (dom.dateRangeGroup) dom.dateRangeGroup.hidden = true;
      if (dom.multiSlotGroup) dom.multiSlotGroup.hidden = true;
    } else {
      dom.inputProfessor.readOnly = false;
      if (currentUser && currentUser.nome && activeProfile === "professor") {
        dom.inputProfessor.value = currentUser.nome;
      }
      if (dom.editSlotGroup) dom.editSlotGroup.hidden = true;
      if (dom.dateRangeGroup) {
        dom.dateRangeGroup.hidden = false;
        if (dom.inputStartDate) dom.inputStartDate.value = selectedDate;
        if (dom.inputEndDate) dom.inputEndDate.value = selectedDate;
      }

      if (dom.multiSlotGroup && dom.multiSlotList) {
        dom.multiSlotList.innerHTML = "";
        const shift = SHIFTS.find(function (s) {
          return s.slots.some(function (sl) {
            return sl.id === timeDef.id;
          });
        });
        const extraSlots = shift
          ? shift.slots.filter(function (sl) {
              return sl.id !== timeDef.id;
            })
          : [];

        if (extraSlots.length > 0) {
          extraSlots.forEach(function (sl) {
            const label = document.createElement("label");
            label.className = "multi-slot-option";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.value = sl.id;
            cb.className = "multi-slot-checkbox";
            const text = document.createElement("span");
            text.textContent = sl.time + " (" + getSlotPeriodText(sl) + ")";
            label.appendChild(cb);
            label.appendChild(text);
            dom.multiSlotList.appendChild(label);
          });
          dom.multiSlotGroup.hidden = false;
        } else {
          dom.multiSlotGroup.hidden = true;
        }
      }
    }

    if (typeof dom.reserveDialog.showModal === "function") {
      dom.reserveDialog.showModal();
    } else {
      dom.reserveDialog.setAttribute("open", "open");
    }
    if (isEditMode) {
      dom.inputSubject.focus();
    } else {
      dom.inputProfessor.focus();
    }
  }

  function closeReserveModal(restoreTriggerFocus) {
    if (dom.reserveDialog.open) {
      if (typeof dom.reserveDialog.close === "function") dom.reserveDialog.close();
      else dom.reserveDialog.removeAttribute("open");
    }
    if (dom.inputProfessor) dom.inputProfessor.readOnly = false;
    clearModalValidation();
    if (restoreTriggerFocus && lastFocusedTrigger && document.body.contains(lastFocusedTrigger)) {
      lastFocusedTrigger.focus();
    }
    pendingReservation = null;
    if (restoreTriggerFocus) lastFocusedTrigger = null;
  }

  async function tryRegisterReservationBatch(labId, startIso, endIso, slotIds, professorValue, subjectValue, activityValue) {
    const targetLab = labsData.find(function (lab) {
      return lab.id === labId;
    });
    if (!targetLab) return { ok: false, reason: "not_found" };

    const isMulti = slotIds.length > 1 || endIso !== startIso || startIso !== selectedDate;
    const bodyPayload = isMulti
      ? {
          laboratorio_id: targetLab.dbId,
          data_inicio: startIso,
          data_fim: endIso,
          horarios: slotIds,
          professor: professorValue,
          disciplina: subjectValue,
          descricao_atividade: activityValue || "",
          atividade: activityValue || ""
        }
      : {
          laboratorio_id: targetLab.dbId,
          data_reserva: startIso,
          horario_slot: slotIds[0],
          professor: professorValue,
          disciplina: subjectValue,
          descricao_atividade: activityValue || "",
          atividade: activityValue || ""
        };

    try {
      const response = await fetch(API_BASE_URL, {
        method: "POST",
        headers: buildAuthHeaders(true),
        body: JSON.stringify(bodyPayload)
      });

      const payload = await response.json().catch(function () {
        return {};
      });

      if (response.status === 409) {
        return {
          ok: false,
          reason: "conflict",
          labName: targetLab.name,
          message: payload.error || "",
          conflicts: Array.isArray(payload.conflicts) ? payload.conflicts : []
        };
      }
      if (!response.ok) {
        return { ok: false, reason: "error", message: payload.error || t("errReserveGeneric") };
      }
      const createdCount = Array.isArray(payload.reservas) ? payload.reservas.length : payload.count || 1;
      return { ok: true, labName: targetLab.name, count: createdCount, payload: payload };
    } catch (_err) {
      return {
        ok: false,
        reason: "network",
        message: t("errNetwork")
      };
    }
  }

  async function handleReserveSubmit(event) {
    event.preventDefault();
    if (!pendingReservation || isRequestInFlight) return;

    const professorValue = dom.inputProfessor.value.trim();
    const subjectValue = dom.inputSubject.value.trim();
    const activityValue = dom.inputActivity ? dom.inputActivity.value.trim() : "";

    let firstInvalid = null;
    if (!professorValue) {
      setFieldError(dom.inputProfessor, dom.errorProfessor, t("errProfRequired"));
      firstInvalid = dom.inputProfessor;
    } else {
      setFieldError(dom.inputProfessor, dom.errorProfessor, "");
    }

    if (!subjectValue) {
      setFieldError(dom.inputSubject, dom.errorSubject, t("errSubjectRequired"));
      if (!firstInvalid) firstInvalid = dom.inputSubject;
    } else {
      setFieldError(dom.inputSubject, dom.errorSubject, "");
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const reservedLabId = pendingReservation.labId;
    const reservedLabName = pendingReservation.labName;
    const reservedSlotId = pendingReservation.slotId;
    const reservedSlotTime = pendingReservation.slotTime;

    if (pendingReservation.mode === "edit") {
      const nextSlotId = dom.inputEditSlot ? dom.inputEditSlot.value : reservedSlotId;
      const nextSlotDef = getAllSlotDefinitions().find(function (s) {
        return s.id === nextSlotId;
      });
      const nextSlotTime = nextSlotDef ? nextSlotDef.time : reservedSlotTime;
      const reservaId = pendingReservation.reservaId;

      isRequestInFlight = true;
      try {
        const response = await fetch(API_BASE_URL + "/" + encodeURIComponent(reservaId), {
          method: "PUT",
          headers: buildAuthHeaders(true),
          body: JSON.stringify({
            horario_slot: nextSlotId,
            disciplina: subjectValue,
            professor: professorValue,
            descricao_atividade: activityValue,
            atividade: activityValue
          })
        });
        const payload = await response.json().catch(function () {
          return {};
        });

        if (response.status === 409) {
          closeReserveModal(false);
          lastFocusedTrigger = null;
          showConflictAlert(payload.error || t("conflictServerDetail", { lab: reservedLabName, time: nextSlotTime }), true);
          return;
        }
        if (!response.ok) {
          closeReserveModal(false);
          lastFocusedTrigger = null;
          showAlertBanner(t("errEditReserve"), payload.error || "", true);
          return;
        }

        closeReserveModal(false);
        lastFocusedTrigger = null;
        hideConflictAlert();
        await loadScheduleFromApi();
        renderSchedule();
        focusUpdatedSlotCard(nextSlotId);
        showToast(t("toastEditReserveSuccess", { lab: reservedLabName, time: nextSlotTime }));
      } catch (_err) {
        closeReserveModal(false);
        lastFocusedTrigger = null;
        showAlertBanner(t("errEditReserve"), t("errNetwork"), true);
      } finally {
        isRequestInFlight = false;
      }
      return;
    }

    const startIso = dom.inputStartDate && dom.inputStartDate.value ? dom.inputStartDate.value : selectedDate;
    const endIso = dom.inputEndDate && dom.inputEndDate.value ? dom.inputEndDate.value : startIso;
    if (endIso < startIso) {
      closeReserveModal(false);
      lastFocusedTrigger = null;
      showAlertBanner(t("errDateRangeOrder"), "", true);
      return;
    }

    const extraSlotIds = dom.multiSlotList
      ? Array.from(dom.multiSlotList.querySelectorAll(".multi-slot-checkbox:checked")).map(function (cb) {
          return cb.value;
        })
      : [];
    const allSlotIds = [reservedSlotId].concat(extraSlotIds);

    isRequestInFlight = true;
    try {
      const res = await tryRegisterReservationBatch(
        reservedLabId,
        startIso,
        endIso,
        allSlotIds,
        professorValue,
        subjectValue,
        activityValue
      );

      closeReserveModal(false);
      lastFocusedTrigger = null;
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(reservedSlotId);

      if (!res.ok) {
        if (res.reason === "conflict") {
          const detail = formatConflictDetails(res.conflicts) ||
            t("conflictServerDetail", { lab: reservedLabName, time: reservedSlotTime });
          showAlertBanner(res.message || t("conflictMain"), detail, true);
        } else {
          showAlertBanner(res.message || t("errReserveGeneric"), "", true);
        }
        return;
      }

      hideConflictAlert();
      showToast(
        res.count === 1
          ? t("toastReserveOne", {
              lab: reservedLabName,
              time: reservedSlotTime,
              subject: subjectValue,
              prof: professorValue
            })
          : t("toastReserveMany", {
              count: res.count,
              lab: reservedLabName,
              subject: subjectValue,
              prof: professorValue
            })
      );
    } finally {
      isRequestInFlight = false;
    }
  }

  function openCancelModal(lab, timeDef, entry, triggerBtn) {
    const periodLabel = getSlotPeriodText(timeDef);
    pendingCancellation = {
      reservaId: entry.reservaId,
      labId: lab.id,
      labName: lab.name,
      slotId: timeDef.id,
      slotTime: timeDef.time,
      slotPeriod: periodLabel
    };
    lastFocusedCancelTrigger = triggerBtn;

    dom.cancelLabName.textContent = lab.name;
    dom.cancelSlotTime.textContent = timeDef.time + " (" + periodLabel + ")";
    dom.cancelSubject.textContent = entry.subject || t("slotSubjectMissing");
    dom.cancelProfessor.textContent = entry.professor || t("slotProfMissingCancel");

    if (typeof dom.cancelDialog.showModal === "function") dom.cancelDialog.showModal();
    else dom.cancelDialog.setAttribute("open", "open");
    dom.btnKeepReservation.focus();
  }

  function closeCancelModal(restoreTriggerFocus) {
    if (dom.cancelDialog.open) {
      if (typeof dom.cancelDialog.close === "function") dom.cancelDialog.close();
      else dom.cancelDialog.removeAttribute("open");
    }
    if (restoreTriggerFocus && lastFocusedCancelTrigger && document.body.contains(lastFocusedCancelTrigger)) {
      lastFocusedCancelTrigger.focus();
    }
    pendingCancellation = null;
    if (restoreTriggerFocus) lastFocusedCancelTrigger = null;
  }

  function focusUpdatedSlotCard(slotId) {
    const updatedCard = dom.scheduleShifts.querySelector('[data-slot-id="' + slotId + '"]');
    if (updatedCard) updatedCard.focus();
  }

  async function deleteReservationById(reservaId) {
    const response = await fetch(API_BASE_URL + "/" + encodeURIComponent(reservaId), {
      method: "DELETE",
      headers: buildAuthHeaders(true),
      body: JSON.stringify({
        perfil: currentUser && currentUser.perfil ? currentUser.perfil : activeProfile,
        nome: currentUser && currentUser.nome ? currentUser.nome : ""
      })
    });
    if (!response.ok) {
      const payload = await response.json().catch(function () {
        return {};
      });
      throw new Error(payload.error || t("errDeleteReserve"));
    }
  }

  async function handleConfirmCancellation() {
    if (!pendingCancellation || isRequestInFlight) return;
    const cancelledReservaId = pendingCancellation.reservaId;
    const cancelledLabName = pendingCancellation.labName;
    const cancelledSlotId = pendingCancellation.slotId;
    const cancelledSlotTime = pendingCancellation.slotTime;

    if (!cancelledReservaId) {
      closeCancelModal(true);
      return;
    }

    isRequestInFlight = true;
    try {
      await deleteReservationById(cancelledReservaId);
      hideConflictAlert();
      closeCancelModal(false);
      lastFocusedCancelTrigger = null;
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(cancelledSlotId);
      showToast(
        t("toastCancelSuccess", { lab: cancelledLabName, time: cancelledSlotTime }),
        "neutral"
      );
    } catch (err) {
      closeCancelModal(true);
      showAlertBanner(t("errCancelReserve"), err.message || "", true);
    } finally {
      isRequestInFlight = false;
    }
  }

  async function handleAuthorizeSlot(lab, timeDef, entry) {
    if (!entry || !entry.reservaId || isRequestInFlight) return;
    isRequestInFlight = true;
    try {
      const response = await fetch(
        API_BASE_URL + "/" + encodeURIComponent(entry.reservaId) + "/aprovar",
        { method: "PATCH" }
      );
      if (!response.ok) {
        const payload = await response.json().catch(function () {
          return {};
        });
        throw new Error(payload.error || t("errApproveReserve"));
      }
      hideConflictAlert();
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(timeDef.id);
      showToast(
        t("toastApproveSuccess", {
          lab: lab.name,
          time: timeDef.time,
          subject: entry.subject,
          prof: entry.professor
        })
      );
    } catch (err) {
      showAlertBanner(t("errAuthorize"), err.message || "", true);
    } finally {
      isRequestInFlight = false;
    }
  }

  async function handleRejectSlot(lab, timeDef, entry) {
    if (!entry || !entry.reservaId || isRequestInFlight) return;
    isRequestInFlight = true;
    try {
      await deleteReservationById(entry.reservaId);
      hideConflictAlert();
      await loadScheduleFromApi();
      renderSchedule();
      focusUpdatedSlotCard(timeDef.id);
      showToast(
        t("toastRejectSuccess", { lab: lab.name, time: timeDef.time }),
        "neutral"
      );
    } catch (err) {
      showAlertBanner(t("errReject"), err.message || "", true);
    } finally {
      isRequestInFlight = false;
    }
  }

  function getShiftTitleText(shift) {
    if (currentLang === "en" && shift.titleEn) {
      return shift.titleEn;
    }
    return shift.title;
  }

  function selectShift(shiftId, moveFocus) {
    if (!shiftId || activeShiftFilter === shiftId) return;
    activeShiftFilter = shiftId;
    dom.shiftTabButtons.forEach(function (btn) {
      const isSelected = btn.dataset.shiftTab === activeShiftFilter;
      btn.setAttribute("aria-selected", String(isSelected));
      btn.setAttribute("tabindex", isSelected ? "0" : "-1");
      if (isSelected && moveFocus) {
        btn.focus();
      }
    });

    const summary = renderSchedule();
    const activeShift = SHIFTS.find(function (s) {
      return s.id === activeShiftFilter;
    });
    const shiftName = activeShift ? getShiftTitleText(activeShift) : activeShiftFilter;
    announce(
      t("shiftShowingPrefix") +
        shiftName +
        ". " +
        formatLabSummaryAnnouncement(summary)
    );
  }

  function getUserInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "IF";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function readAllProfilePrefs() {
    try {
      const raw = readStorage(STORAGE_KEYS.profilePrefs);
      return raw ? JSON.parse(raw) : {};
    } catch (_err) {
      return {};
    }
  }

  function getUserPrefsKey(user) {
    if (!user) return "";
    return String(user.email || user.id || user.nome || "default").toLowerCase();
  }

  function loadUserProfilePrefs(user) {
    const key = getUserPrefsKey(user);
    if (!key) return {};
    const all = readAllProfilePrefs();
    return all[key] || {};
  }

  function saveUserProfilePrefs(user, patch) {
    const key = getUserPrefsKey(user);
    if (!key) return;
    const all = readAllProfilePrefs();
    const current = all[key] || {};
    all[key] = Object.assign({}, current, patch);
    writeStorage(STORAGE_KEYS.profilePrefs, JSON.stringify(all));
  }

  function renderAvatarElement(container, name, avatarDataUrl) {
    if (!container) return;
    container.innerHTML = "";
    if (avatarDataUrl) {
      const img = document.createElement("img");
      img.src = avatarDataUrl;
      img.alt = "";
      container.appendChild(img);
    } else {
      container.textContent = getUserInitials(name);
    }
  }

  function syncUserProfileUI() {
    if (!currentUser) return;
    const displayName = currentUser.nome || t("userFallbackName");
    const avatarUrl = currentUser.foto_perfil || "";
    const isCoord = currentUser.perfil === "coordenador";
    const roleLabel = isCoord ? t("roleCoord") : t("roleProf");

    if (dom.userBadge) {
      dom.userBadge.textContent = displayName;
    }
    if (dom.profileDisplayName) {
      dom.profileDisplayName.textContent = displayName;
    }
    if (dom.profileDisplayEmail) {
      dom.profileDisplayEmail.textContent = currentUser.email || "—";
    }
    if (dom.profileDisplayRole) {
      dom.profileDisplayRole.textContent = roleLabel;
    }
    if (dom.inputProfileName) {
      dom.inputProfileName.value = displayName;
    }
    if (dom.btnRemovePhoto) {
      dom.btnRemovePhoto.hidden = !avatarUrl;
    }

    renderAvatarElement(dom.headerAvatar, displayName, avatarUrl);
    renderAvatarElement(dom.popoverAvatar, displayName, avatarUrl);
  }

  async function updateUserProfileOnServer(patch) {
    if (!currentUser) {
      throw new Error(t("profileUpdateError"));
    }
    const response = await fetch(AUTH_API_URL + "/perfil", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        Object.assign(
          {
            id: currentUser.id,
            email: currentUser.email
          },
          patch
        )
      )
    });
    const payload = await response.json().catch(function () {
      return {};
    });
    if (!response.ok) {
      throw new Error(payload.error || t("profileUpdateError"));
    }
    return payload;
  }

  function isProfilePopoverOpen() {
    return Boolean(dom.profilePopover && !dom.profilePopover.hidden);
  }

  function setProfilePasswordFeedback(message, isSuccess) {
    if (!dom.profilePasswordFeedback) return;
    dom.profilePasswordFeedback.classList.remove(
      "profile-popover__feedback--error",
      "profile-popover__feedback--success"
    );
    if (!message) {
      dom.profilePasswordFeedback.textContent = "";
      dom.profilePasswordFeedback.hidden = true;
      return;
    }
    dom.profilePasswordFeedback.textContent = message;
    dom.profilePasswordFeedback.classList.add(
      isSuccess ? "profile-popover__feedback--success" : "profile-popover__feedback--error"
    );
    dom.profilePasswordFeedback.hidden = false;
  }

  function setProfilePasswordSectionOpen(isOpen) {
    if (dom.formProfilePassword) {
      dom.formProfilePassword.hidden = !isOpen;
    }
    if (dom.btnTogglePasswordSection) {
      dom.btnTogglePasswordSection.setAttribute("aria-expanded", String(Boolean(isOpen)));
    }
  }

  function resetProfilePasswordForm() {
    if (dom.formProfilePassword) dom.formProfilePassword.reset();
    setProfilePasswordFeedback("", false);
    setProfilePasswordSectionOpen(false);
  }

  function openProfilePopover() {
    if (!dom.profilePopover || !dom.btnProfileMenu) return;
    syncUserProfileUI();
    resetProfilePasswordForm();
    dom.profilePopover.hidden = false;
    dom.btnProfileMenu.setAttribute("aria-expanded", "true");
    if (dom.inputProfileName) {
      dom.inputProfileName.focus();
    }
  }

  function closeProfilePopover(restoreFocus) {
    if (!dom.profilePopover || !dom.btnProfileMenu) return;
    if (dom.profilePopover.hidden) return;
    dom.profilePopover.hidden = true;
    dom.btnProfileMenu.setAttribute("aria-expanded", "false");
    resetProfilePasswordForm();
    if (restoreFocus) {
      dom.btnProfileMenu.focus();
    }
  }

  function resizeAvatarFile(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Falha ao ler arquivo."));
      };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () {
          reject(new Error("Arquivo de imagem inválido."));
        };
        img.onload = function () {
          const maxSize = 128;
          const canvas = document.createElement("canvas");
          canvas.width = maxSize;
          canvas.height = maxSize;
          const ctx = canvas.getContext("2d");
          const size = Math.min(img.width, img.height);
          const sx = (img.width - size) / 2;
          const sy = (img.height - size) / 2;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, maxSize, maxSize);
          ctx.drawImage(img, sx, sy, size, size, 0, 0, maxSize, maxSize);
          let dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          if (dataUrl.length > 45000) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.55);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Modal Administrativo de Usuários - renderização compartilhada para suporte a i18n imediato
  function renderUsersList(users) {
    if (!dom.usersListContainer) return;
    dom.usersListContainer.innerHTML = "";
    cachedUsers = Array.isArray(users) ? users : [];

    if (cachedUsers.length === 0) {
      const emptyEl = document.createElement("p");
      emptyEl.className = "users-feedback";
      emptyEl.textContent = t("usersEmpty");
      dom.usersListContainer.appendChild(emptyEl);
      return;
    }

    cachedUsers.forEach(function (u) {
      const isCoord = u.perfil === "coordenador";
      const isSelf =
        currentUser &&
        ((currentUser.id && Number(u.id) === Number(currentUser.id)) ||
          (currentUser.email && String(u.email || "").toLowerCase() === String(currentUser.email).toLowerCase()));

      const row = document.createElement("div");
      row.className = "user-row";

      const info = document.createElement("div");
      info.className = "user-row__info";

      const top = document.createElement("div");
      top.className = "user-row__top";

      const nameEl = document.createElement("p");
      nameEl.className = "user-row__name";
      nameEl.textContent = u.nome || t("userFallbackName");
      top.appendChild(nameEl);

      if (isSelf) {
        const selfTag = document.createElement("span");
        selfTag.className = "user-row__self-tag";
        selfTag.textContent = t("usersSelfBadge");
        top.appendChild(selfTag);
      }

      const emailEl = document.createElement("p");
      emailEl.className = "user-row__email";
      emailEl.textContent = u.email || "—";

      info.appendChild(top);
      info.appendChild(emailEl);

      if (u.criado_em) {
        const parsedCreated = new Date(u.criado_em);
        if (!Number.isNaN(parsedCreated.getTime())) {
          const metaEl = document.createElement("p");
          metaEl.className = "user-row__meta";
          metaEl.textContent = t("usersCreatedAt", {
            date: parsedCreated.toLocaleDateString(getDateLocale())
          });
          info.appendChild(metaEl);
        }
      }

      const actionsWrap = document.createElement("div");
      actionsWrap.className = "user-row__actions";

      const roleBadge = document.createElement("span");
      roleBadge.className = "user-role-badge " + (isCoord ? "user-role-badge--coord" : "user-role-badge--prof");
      roleBadge.textContent = isCoord ? t("roleCoord") : t("roleProf");
      actionsWrap.appendChild(roleBadge);

      const nextRole = isCoord ? "professor" : "coordenador";
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn-role-toggle" + (isCoord ? " btn-role-toggle--demote" : "");
      toggleBtn.textContent = isCoord ? t("usersDemoteBtn") : t("usersPromoteBtn");
      toggleBtn.disabled = Boolean(isSelf && isCoord);

      toggleBtn.addEventListener("click", async function () {
        if (isRequestInFlight || (isSelf && isCoord)) return;
        isRequestInFlight = true;
        toggleBtn.disabled = true;
        try {
          const response = await fetch(
            USERS_API_URL + "/" + encodeURIComponent(u.id) + "/perfil",
            {
              method: "PATCH",
              headers: buildAuthHeaders(true),
              body: JSON.stringify({ perfil: nextRole })
            }
          );
          const payload = await response.json().catch(function () {
            return {};
          });
          if (!response.ok) {
            if (dom.usersFeedback) {
              dom.usersFeedback.textContent = payload.error || t("usersRoleUpdateError");
              dom.usersFeedback.hidden = false;
            }
            return;
          }
          if (dom.usersFeedback) dom.usersFeedback.hidden = true;
          cachedUsers = cachedUsers.map(function (item) {
            return Number(item.id) === Number(u.id) ? Object.assign({}, item, { perfil: payload.perfil }) : item;
          });
          renderUsersList(cachedUsers);
          showToast(
            t("usersRoleUpdatedToast", {
              name: payload.nome || u.nome,
              role: payload.perfil === "coordenador" ? t("roleCoord") : t("roleProf")
            })
          );
        } catch (_err) {
          if (dom.usersFeedback) {
            dom.usersFeedback.textContent = t("errApiConnection");
            dom.usersFeedback.hidden = false;
          }
        } finally {
          isRequestInFlight = false;
        }
      });

      const resetPassBtn = document.createElement("button");
      resetPassBtn.type = "button";
      resetPassBtn.className = "btn-reset-password";
      resetPassBtn.textContent = t("usersResetPassBtn");
      resetPassBtn.addEventListener("click", function () {
        if (typeof window.__openResetUserPasswordModal === "function") {
          window.__openResetUserPasswordModal(u, resetPassBtn);
        }
      });

      actionsWrap.appendChild(toggleBtn);
      actionsWrap.appendChild(resetPassBtn);
      row.appendChild(info);
      row.appendChild(actionsWrap);
      dom.usersListContainer.appendChild(row);
    });
  }

  function applyLanguage(lang, shouldAnnounce, shouldRender) {
    currentLang = lang === "en" ? "en" : "pt-BR";
    dom.html.lang = currentLang;
    writeStorage(STORAGE_KEYS.language, currentLang);

    if (dom.btnLangPt) dom.btnLangPt.setAttribute("aria-pressed", String(currentLang === "pt-BR"));
    if (dom.btnLangEn) dom.btnLangEn.setAttribute("aria-pressed", String(currentLang === "en"));

    document.title = t("pageTitle");

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach(function (el) {
      el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel));
    });
    document.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      el.setAttribute("title", t(el.dataset.i18nTitle));
    });

    if (dom.btnSubmitAuth) {
      dom.btnSubmitAuth.textContent =
        authMode === "register" ? t("authBtnRegister") : t("authBtnLogin");
    }

    syncUserProfileUI();
    if (shouldRender) {
      renderWeekStrip();
      renderLabTabs();
      renderSchedule();
      if (dom.usersDialog && dom.usersDialog.open && cachedUsers.length > 0) {
        renderUsersList(cachedUsers);
      }
    }
    if (shouldAnnounce) {
      announce(t("langChangedAnnounce"));
    }
  }

  function applyProfile(profile, shouldRender) {
    activeProfile = profile === "coordenador" ? "coordenador" : "professor";
    const isCoordinator = activeProfile === "coordenador";
    if (dom.labAdminActions) {
      dom.labAdminActions.hidden = !isCoordinator;
    }
    if (dom.btnNewLab) {
      dom.btnNewLab.hidden = !isCoordinator;
    }
    if (dom.btnEditLab) {
      dom.btnEditLab.hidden = !isCoordinator || labsData.length === 0;
    }
    if (dom.btnDeleteLab) {
      dom.btnDeleteLab.hidden = !isCoordinator || labsData.length === 0;
    }
    if (dom.btnUsers) {
      dom.btnUsers.hidden = !isCoordinator;
    }
    writeStorage(STORAGE_KEYS.profile, activeProfile);

    if (shouldRender) renderSchedule();
  }

  function showAppForUser(user) {
    currentUser = Object.assign({}, user || {}, {
      nome: (user && user.nome) || t("userFallbackName"),
      foto_perfil: (user && user.foto_perfil) || null
    });
    document.body.classList.remove("not-logged");
    closeProfilePopover(false);
    applyProfile(currentUser.perfil, true);
    syncUserProfileUI();
  }

  function showLoginScreen() {
    closeProfilePopover(false);
    currentUser = null;
    document.body.classList.add("not-logged");
    if (dom.errorAuth) dom.errorAuth.textContent = "";
    if (dom.authForm) dom.authForm.reset();
    if (dom.inputAuthEmail) dom.inputAuthEmail.focus();
  }

  function applyFontScale(scale, shouldAnnounce) {
    currentFontScale = Math.min(FONT_LIMITS.max, Math.max(FONT_LIMITS.min, scale));
    dom.html.style.fontSize = currentFontScale + "%";
    dom.fontScaleIndicator.textContent = currentFontScale + "%";
    writeStorage(STORAGE_KEYS.fontScale, String(currentFontScale));
    if (shouldAnnounce) announce(t("fontScaleAnnounce", { scale: currentFontScale }));
  }

  function handleFontIncrease() {
    if (currentFontScale >= FONT_LIMITS.max) {
      announce(t("fontMaxAnnounce", { max: FONT_LIMITS.max }));
      return;
    }
    applyFontScale(currentFontScale + FONT_LIMITS.step, true);
  }

  function handleFontDecrease() {
    if (currentFontScale <= FONT_LIMITS.min) {
      announce(t("fontMinAnnounce", { min: FONT_LIMITS.min }));
      return;
    }
    applyFontScale(currentFontScale - FONT_LIMITS.step, true);
  }

  function applyHighContrast(enabled, shouldAnnounce) {
    isHighContrast = Boolean(enabled);
    dom.html.classList.toggle("high-contrast", isHighContrast);
    dom.btnHighContrast.setAttribute("aria-pressed", String(isHighContrast));
    writeStorage(STORAGE_KEYS.highContrast, String(isHighContrast));
    if (shouldAnnounce) {
      announce(isHighContrast ? t("hcOn") : t("hcOff"));
    }
  }

  async function init() {
    const savedFont = parseInt(readStorage(STORAGE_KEYS.fontScale), 10);
    if (!Number.isNaN(savedFont)) applyFontScale(savedFont, false);
    else applyFontScale(FONT_LIMITS.defaultScale, false);

    applyHighContrast(readStorage(STORAGE_KEYS.highContrast) === "true", false);
    applyLanguage(readStorage(STORAGE_KEYS.language) || "pt-BR", false, false);

    dom.btnFontIncrease.addEventListener("click", handleFontIncrease);
    dom.btnFontDecrease.addEventListener("click", handleFontDecrease);
    dom.btnHighContrast.addEventListener("click", function () {
      applyHighContrast(!isHighContrast, true);
    });

    if (dom.btnLangPt) {
      dom.btnLangPt.addEventListener("click", function () {
        if (currentLang !== "pt-BR") applyLanguage("pt-BR", true, true);
      });
    }
    if (dom.btnLangEn) {
      dom.btnLangEn.addEventListener("click", function () {
        if (currentLang !== "en") applyLanguage("en", true, true);
      });
    }

    if (dom.btnProfileMenu && dom.profilePopover) {
      dom.btnProfileMenu.addEventListener("click", function (event) {
        event.stopPropagation();
        if (isProfilePopoverOpen()) {
          closeProfilePopover(false);
        } else {
          openProfilePopover();
        }
      });

      document.addEventListener("click", function (event) {
        if (
          isProfilePopoverOpen() &&
          !dom.profilePopover.contains(event.target) &&
          !dom.btnProfileMenu.contains(event.target)
        ) {
          closeProfilePopover(false);
        }
      });

      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && isProfilePopoverOpen()) {
          event.preventDefault();
          closeProfilePopover(true);
        }
      });
    }

    if (dom.formProfileName) {
      dom.formProfileName.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!currentUser || !dom.inputProfileName || isRequestInFlight) return;
        const newName = dom.inputProfileName.value.trim();
        if (!newName) {
          dom.inputProfileName.focus();
          return;
        }
        isRequestInFlight = true;
        try {
          const updatedUser = await updateUserProfileOnServer({ nome: newName });
          currentUser = updatedUser;
          writeStorage(STORAGE_KEYS.user, JSON.stringify(updatedUser));
          saveUserProfilePrefs(updatedUser, { nome: updatedUser.nome });
          syncUserProfileUI();
          renderSchedule();
          showToast(t("profileNameUpdated", { name: updatedUser.nome }));
        } catch (err) {
          showToast(err.message || t("profileUpdateError"), "neutral");
        } finally {
          isRequestInFlight = false;
        }
      });
    }

    if (dom.inputProfilePhoto) {
      dom.inputProfilePhoto.addEventListener("change", async function () {
        if (!currentUser || !dom.inputProfilePhoto.files || !dom.inputProfilePhoto.files[0] || isRequestInFlight) return;
        const file = dom.inputProfilePhoto.files[0];
        isRequestInFlight = true;
        try {
          const dataUrl = await resizeAvatarFile(file);
          const updatedUser = await updateUserProfileOnServer({ foto_perfil: dataUrl });
          currentUser = updatedUser;
          writeStorage(STORAGE_KEYS.user, JSON.stringify(updatedUser));
          saveUserProfilePrefs(updatedUser, { avatar: updatedUser.foto_perfil || "" });
          syncUserProfileUI();
          showToast(t("profilePhotoUpdated"));
        } catch (err) {
          showToast(err.message || t("profilePhotoError"), "neutral");
        } finally {
          isRequestInFlight = false;
          dom.inputProfilePhoto.value = "";
        }
      });
    }

    if (dom.btnRemovePhoto) {
      dom.btnRemovePhoto.addEventListener("click", async function () {
        if (!currentUser || isRequestInFlight) return;
        isRequestInFlight = true;
        try {
          const updatedUser = await updateUserProfileOnServer({ foto_perfil: null });
          currentUser = updatedUser;
          writeStorage(STORAGE_KEYS.user, JSON.stringify(updatedUser));
          saveUserProfilePrefs(updatedUser, { avatar: "" });
          syncUserProfileUI();
          showToast(t("profilePhotoRemoved"), "neutral");
        } catch (err) {
          showToast(err.message || t("profileUpdateError"), "neutral");
        } finally {
          isRequestInFlight = false;
        }
      });
    }

    if (dom.btnTogglePasswordSection && dom.formProfilePassword) {
      dom.btnTogglePasswordSection.addEventListener("click", function () {
        const willOpen = dom.formProfilePassword.hidden;
        setProfilePasswordSectionOpen(willOpen);
        if (willOpen) {
          setProfilePasswordFeedback("", false);
          if (dom.inputCurrentPassword) dom.inputCurrentPassword.focus();
        }
      });
    }

    if (dom.formProfilePassword) {
      dom.formProfilePassword.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!currentUser || isRequestInFlight) return;

        const senhaAtual = dom.inputCurrentPassword ? dom.inputCurrentPassword.value : "";
        const novaSenha = dom.inputNewPassword ? dom.inputNewPassword.value : "";
        const confirmarSenha = dom.inputConfirmPassword ? dom.inputConfirmPassword.value : "";

        if (!senhaAtual || !novaSenha || !confirmarSenha) {
          setProfilePasswordFeedback(t("profilePasswordRequired"), false);
          if (!senhaAtual && dom.inputCurrentPassword) dom.inputCurrentPassword.focus();
          else if (!novaSenha && dom.inputNewPassword) dom.inputNewPassword.focus();
          else if (dom.inputConfirmPassword) dom.inputConfirmPassword.focus();
          return;
        }

        if (novaSenha.length < 6) {
          setProfilePasswordFeedback(t("profilePasswordMinLength"), false);
          if (dom.inputNewPassword) dom.inputNewPassword.focus();
          return;
        }

        if (novaSenha !== confirmarSenha) {
          setProfilePasswordFeedback(t("profilePasswordMismatch"), false);
          if (dom.inputConfirmPassword) dom.inputConfirmPassword.focus();
          return;
        }

        isRequestInFlight = true;
        if (dom.btnSavePassword) dom.btnSavePassword.disabled = true;
        setProfilePasswordFeedback("", false);

        try {
          const response = await fetch(AUTH_API_URL + "/senha", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: currentUser.id,
              email: currentUser.email,
              senhaAtual: senhaAtual,
              novaSenha: novaSenha
            })
          });
          const payload = await response.json().catch(function () {
            return {};
          });

          if (response.status === 401) {
            setProfilePasswordFeedback(t("profilePasswordWrongCurrent"), false);
            if (dom.inputCurrentPassword) dom.inputCurrentPassword.focus();
            return;
          }

          if (!response.ok) {
            setProfilePasswordFeedback(payload.error || t("profilePasswordError"), false);
            return;
          }

          dom.formProfilePassword.reset();
          setProfilePasswordFeedback(t("profilePasswordSuccess"), true);
          showToast(t("profilePasswordSuccess"));
        } catch (_err) {
          setProfilePasswordFeedback(t("errNetwork"), false);
        } finally {
          isRequestInFlight = false;
          if (dom.btnSavePassword) dom.btnSavePassword.disabled = false;
        }
      });
    }

    if (dom.btnPrintSchedule) {
      dom.btnPrintSchedule.addEventListener("click", function () {
        window.print();
      });
    }

    if (dom.btnSair) {
      dom.btnSair.addEventListener("click", function () {
        writeStorage(STORAGE_KEYS.user, "");
        showLoginScreen();
      });
    }

    dom.btnCloseConflictAlert.addEventListener("click", function () {
      hideConflictAlert();
      dom.schedulePanel.focus();
    });

    dom.reserveForm.addEventListener("submit", handleReserveSubmit);
    dom.btnCancelModal.addEventListener("click", function () {
      closeReserveModal(true);
    });
    dom.btnCloseModal.addEventListener("click", function () {
      closeReserveModal(true);
    });
    dom.reserveDialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeReserveModal(true);
    });
    dom.reserveDialog.addEventListener("click", function (event) {
      if (event.target === dom.reserveDialog) closeReserveModal(true);
    });
    dom.inputProfessor.addEventListener("input", function () {
      if (dom.inputProfessor.value.trim()) setFieldError(dom.inputProfessor, dom.errorProfessor, "");
    });
    dom.inputSubject.addEventListener("input", function () {
      if (dom.inputSubject.value.trim()) setFieldError(dom.inputSubject, dom.errorSubject, "");
    });

    dom.btnConfirmCancellation.addEventListener("click", handleConfirmCancellation);
    dom.btnKeepReservation.addEventListener("click", function () {
      closeCancelModal(true);
    });
    dom.btnCloseCancelModal.addEventListener("click", function () {
      closeCancelModal(true);
    });
    dom.cancelDialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeCancelModal(true);
    });
    dom.cancelDialog.addEventListener("click", function (event) {
      if (event.target === dom.cancelDialog) closeCancelModal(true);
    });

    // Modal de Novo Laboratório (Coordenador)
    function closeNewLabModal() {
      if (dom.newLabDialog && dom.newLabDialog.open) dom.newLabDialog.close();
      if (dom.newLabForm) dom.newLabForm.reset();
      if (dom.errorLabName) setFieldError(dom.inputLabName, dom.errorLabName, "");
    }

    if (dom.btnNewLab && dom.newLabDialog) {
      dom.btnNewLab.addEventListener("click", function () {
        dom.newLabDialog.showModal();
        dom.inputLabName.focus();
      });
      dom.btnCloseNewLab.addEventListener("click", closeNewLabModal);
      dom.btnCancelNewLab.addEventListener("click", closeNewLabModal);
      dom.newLabDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeNewLabModal();
      });
      dom.newLabDialog.addEventListener("click", function (event) {
        if (event.target === dom.newLabDialog) closeNewLabModal();
      });

      dom.newLabForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const nome = dom.inputLabName.value.trim();
        if (!nome) {
          setFieldError(dom.inputLabName, dom.errorLabName, t("errLabNameRequired"));
          dom.inputLabName.focus();
          return;
        }
        setFieldError(dom.inputLabName, dom.errorLabName, "");

        try {
          const response = await fetch(LABS_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome: nome })
          });
          const payload = await response.json().catch(function () {
            return {};
          });
          if (!response.ok) {
            setFieldError(dom.inputLabName, dom.errorLabName, payload.error || t("errSaveLab"));
            return;
          }
          closeNewLabModal();
          await loadScheduleFromApi();
          if (payload.codigo) activeLabId = payload.codigo;
          renderLabTabs();
          applyProfile(activeProfile, false);
          renderSchedule();
          showToast(t("toastLabAdded", { name: nome }));
        } catch (_err) {
          setFieldError(dom.inputLabName, dom.errorLabName, t("errApiConnection"));
        }
      });
    }

    // Modal de Exclusão de Laboratório (Coordenador)
    let pendingDeleteLab = null;

    function closeDeleteLabModal(restoreFocus) {
      if (dom.deleteLabDialog && dom.deleteLabDialog.open) {
        dom.deleteLabDialog.close();
      }
      pendingDeleteLab = null;
      if (restoreFocus && dom.btnDeleteLab && !dom.btnDeleteLab.hidden) {
        dom.btnDeleteLab.focus();
      }
    }

    if (dom.btnDeleteLab && dom.deleteLabDialog) {
      dom.btnDeleteLab.addEventListener("click", function () {
        if (activeProfile !== "coordenador") return;
        const activeLab = labsData.find(function (lab) {
          return lab.id === activeLabId;
        });
        if (!activeLab || !activeLab.dbId) return;

        pendingDeleteLab = activeLab;
        if (dom.deleteLabName) {
          dom.deleteLabName.textContent = activeLab.name;
        }
        dom.deleteLabDialog.showModal();
        if (dom.btnKeepLab) dom.btnKeepLab.focus();
      });

      dom.btnCloseDeleteLab.addEventListener("click", function () {
        closeDeleteLabModal(true);
      });
      dom.btnKeepLab.addEventListener("click", function () {
        closeDeleteLabModal(true);
      });
      dom.deleteLabDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeDeleteLabModal(true);
      });
      dom.deleteLabDialog.addEventListener("click", function (event) {
        if (event.target === dom.deleteLabDialog) closeDeleteLabModal(true);
      });

      dom.btnConfirmDeleteLab.addEventListener("click", async function () {
        if (!pendingDeleteLab || isRequestInFlight || activeProfile !== "coordenador") return;
        const labToDelete = pendingDeleteLab;
        isRequestInFlight = true;
        try {
          const response = await fetch(
            LABS_API_URL + "/" + encodeURIComponent(labToDelete.dbId),
            {
              method: "DELETE",
              headers: buildAuthHeaders(true),
              body: JSON.stringify({
                perfil: currentUser && currentUser.perfil ? currentUser.perfil : activeProfile
              })
            }
          );
          const payload = await response.json().catch(function () {
            return {};
          });
          if (!response.ok) {
            closeDeleteLabModal(true);
            showAlertBanner(
              t("errDeleteLab"),
              payload.error || "",
              true
            );
            return;
          }

          closeDeleteLabModal(false);
          hideConflictAlert();
          await loadScheduleFromApi();
          if (labsData.length > 0 && !labsData.some(function (l) { return l.id === activeLabId; })) {
            activeLabId = labsData[0].id;
          }
          renderLabTabs();
          applyProfile(activeProfile, false);
          renderSchedule();
          showToast(t("toastLabDeleted", { name: labToDelete.name }), "neutral");
        } catch (_err) {
          closeDeleteLabModal(true);
          showAlertBanner(
            t("errDeleteLab"),
            t("errApiConnection"),
            true
          );
        } finally {
          isRequestInFlight = false;
        }
      });
    }

    // Modal de Edição de Laboratório (Coordenador)
    let pendingEditLab = null;

    function closeEditLabModal(restoreFocus) {
      if (dom.editLabDialog && dom.editLabDialog.open) {
        dom.editLabDialog.close();
      }
      if (dom.editLabForm) dom.editLabForm.reset();
      if (dom.errorEditLabName) {
        setFieldError(dom.inputEditLabName, dom.errorEditLabName, "");
      }
      pendingEditLab = null;
      if (restoreFocus && dom.btnEditLab && !dom.btnEditLab.hidden) {
        dom.btnEditLab.focus();
      }
    }

    if (dom.btnEditLab && dom.editLabDialog) {
      dom.btnEditLab.addEventListener("click", function () {
        if (activeProfile !== "coordenador") return;
        const activeLab = labsData.find(function (lab) {
          return lab.id === activeLabId;
        });
        if (!activeLab || !activeLab.dbId) return;

        pendingEditLab = activeLab;
        if (dom.inputEditLabName) dom.inputEditLabName.value = activeLab.name || "";
        if (dom.inputEditLabCampus) dom.inputEditLabCampus.value = activeLab.campus || "";
        if (dom.errorEditLabName) {
          setFieldError(dom.inputEditLabName, dom.errorEditLabName, "");
        }
        dom.editLabDialog.showModal();
        if (dom.inputEditLabName) dom.inputEditLabName.focus();
      });

      dom.btnCloseEditLab.addEventListener("click", function () {
        closeEditLabModal(true);
      });
      dom.btnCancelEditLab.addEventListener("click", function () {
        closeEditLabModal(true);
      });
      dom.editLabDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeEditLabModal(true);
      });
      dom.editLabDialog.addEventListener("click", function (event) {
        if (event.target === dom.editLabDialog) closeEditLabModal(true);
      });

      dom.editLabForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!pendingEditLab || isRequestInFlight || activeProfile !== "coordenador") return;

        const nome = dom.inputEditLabName.value.trim();
        const campus = dom.inputEditLabCampus ? dom.inputEditLabCampus.value.trim() : "";
        if (!nome) {
          setFieldError(dom.inputEditLabName, dom.errorEditLabName, t("errLabNameRequired"));
          dom.inputEditLabName.focus();
          return;
        }
        setFieldError(dom.inputEditLabName, dom.errorEditLabName, "");

        isRequestInFlight = true;
        try {
          const response = await fetch(
            LABS_API_URL + "/" + encodeURIComponent(pendingEditLab.dbId),
            {
              method: "PUT",
              headers: buildAuthHeaders(true),
              body: JSON.stringify({ nome: nome, campus: campus })
            }
          );
          const payload = await response.json().catch(function () {
            return {};
          });
          if (!response.ok) {
            setFieldError(dom.inputEditLabName, dom.errorEditLabName, payload.error || t("errEditLab"));
            return;
          }
          closeEditLabModal(true);
          await loadScheduleFromApi();
          renderLabTabs();
          applyProfile(activeProfile, false);
          renderSchedule();
          showToast(t("toastLabUpdated", { name: nome }));
        } catch (_err) {
          setFieldError(dom.inputEditLabName, dom.errorEditLabName, t("errApiConnection"));
        } finally {
          isRequestInFlight = false;
        }
      });
    }

    // Modal Administrativo de Usuários (Exclusivo Coordenador)
    async function openUsersModal() {
      if (!dom.usersDialog || activeProfile !== "coordenador") return;
      if (dom.usersFeedback) {
        dom.usersFeedback.textContent = t("usersLoading");
        dom.usersFeedback.hidden = false;
      }
      if (dom.usersListContainer) dom.usersListContainer.innerHTML = "";
      dom.usersDialog.showModal();
      if (dom.btnCloseUsers) dom.btnCloseUsers.focus();

      try {
        const response = await fetch(USERS_API_URL, {
          method: "GET",
          headers: buildAuthHeaders(false)
        });
        const payload = await response.json().catch(function () {
          return [];
        });
        if (!response.ok) {
          if (dom.usersFeedback) {
            dom.usersFeedback.textContent = (payload && payload.error) || t("usersLoadError");
            dom.usersFeedback.hidden = false;
          }
          return;
        }
        if (dom.usersFeedback) dom.usersFeedback.hidden = true;
        renderUsersList(payload);
      } catch (_err) {
        if (dom.usersFeedback) {
          dom.usersFeedback.textContent = t("errApiConnection");
          dom.usersFeedback.hidden = false;
        }
      }
    }

    function closeUsersModal(restoreFocus) {
      if (dom.usersDialog && dom.usersDialog.open) {
        dom.usersDialog.close();
      }
      if (restoreFocus && dom.btnUsers && !dom.btnUsers.hidden) {
        dom.btnUsers.focus();
      }
    }

    if (dom.btnUsers && dom.usersDialog) {
      dom.btnUsers.addEventListener("click", openUsersModal);
      dom.btnCloseUsers.addEventListener("click", function () {
        closeUsersModal(true);
      });
      dom.btnCloseUsersFooter.addEventListener("click", function () {
        closeUsersModal(true);
      });
      dom.usersDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeUsersModal(true);
      });
      dom.usersDialog.addEventListener("click", function (event) {
        if (event.target === dom.usersDialog) closeUsersModal(true);
      });
    }

    // Modal de Redefinição de Senha pelo Coordenador
    let pendingResetPassUser = null;
    let lastResetPassTrigger = null;

    function closeResetPassModal(restoreFocus) {
      if (dom.resetPassDialog && dom.resetPassDialog.open) {
        dom.resetPassDialog.close();
      }
      if (dom.resetPassForm) dom.resetPassForm.reset();
      if (dom.inputResetNewPassword && dom.errorResetNewPassword) {
        setFieldError(dom.inputResetNewPassword, dom.errorResetNewPassword, "");
      }
      pendingResetPassUser = null;
      if (restoreFocus && lastResetPassTrigger && document.body.contains(lastResetPassTrigger)) {
        lastResetPassTrigger.focus();
      }
      if (restoreFocus) lastResetPassTrigger = null;
    }

    window.__openResetUserPasswordModal = function (targetUser, triggerEl) {
      if (!dom.resetPassDialog || activeProfile !== "coordenador" || !targetUser) return;
      pendingResetPassUser = targetUser;
      lastResetPassTrigger = triggerEl || null;
      if (dom.resetUserName) dom.resetUserName.textContent = targetUser.nome || t("userFallbackName");
      if (dom.resetUserEmail) dom.resetUserEmail.textContent = targetUser.email || "—";
      if (dom.resetPassForm) dom.resetPassForm.reset();
      if (dom.inputResetNewPassword && dom.errorResetNewPassword) {
        setFieldError(dom.inputResetNewPassword, dom.errorResetNewPassword, "");
      }
      dom.resetPassDialog.showModal();
      if (dom.inputResetNewPassword) dom.inputResetNewPassword.focus();
    };

    if (dom.resetPassDialog && dom.resetPassForm) {
      dom.btnCloseResetPass.addEventListener("click", function () {
        closeResetPassModal(true);
      });
      dom.btnCancelResetPass.addEventListener("click", function () {
        closeResetPassModal(true);
      });
      dom.resetPassDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeResetPassModal(true);
      });
      dom.resetPassDialog.addEventListener("click", function (event) {
        if (event.target === dom.resetPassDialog) closeResetPassModal(true);
      });
      if (dom.inputResetNewPassword) {
        dom.inputResetNewPassword.addEventListener("input", function () {
          if (dom.inputResetNewPassword.value.length >= 6) {
            setFieldError(dom.inputResetNewPassword, dom.errorResetNewPassword, "");
          }
        });
      }

      dom.resetPassForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!pendingResetPassUser || isRequestInFlight || activeProfile !== "coordenador") return;

        const novaSenha = dom.inputResetNewPassword ? dom.inputResetNewPassword.value : "";
        if (!novaSenha || novaSenha.length < 6) {
          setFieldError(dom.inputResetNewPassword, dom.errorResetNewPassword, t("resetPassErrMin"));
          if (dom.inputResetNewPassword) dom.inputResetNewPassword.focus();
          return;
        }
        setFieldError(dom.inputResetNewPassword, dom.errorResetNewPassword, "");

        const targetUser = pendingResetPassUser;
        isRequestInFlight = true;
        try {
          const response = await fetch(
            USERS_API_URL + "/" + encodeURIComponent(targetUser.id) + "/resetar-senha",
            {
              method: "PATCH",
              headers: buildAuthHeaders(true),
              body: JSON.stringify({ novaSenha: novaSenha })
            }
          );
          const payload = await response.json().catch(function () {
            return {};
          });
          if (!response.ok) {
            setFieldError(
              dom.inputResetNewPassword,
              dom.errorResetNewPassword,
              payload.error || t("resetPassError")
            );
            return;
          }
          closeResetPassModal(true);
          showToast(t("resetPassSuccessToast", { name: targetUser.nome || targetUser.email }));
        } catch (_err) {
          setFieldError(dom.inputResetNewPassword, dom.errorResetNewPassword, t("errApiConnection"));
        } finally {
          isRequestInFlight = false;
        }
      });
    }

    // Modal Esqueci minha senha? (Tela de Login)
    function setForgotFeedback(message) {
      if (!dom.forgotFeedback) return;
      dom.forgotFeedback.classList.remove("profile-popover__feedback--error", "profile-popover__feedback--success");
      if (!message) {
        dom.forgotFeedback.textContent = "";
        dom.forgotFeedback.hidden = true;
        return;
      }
      dom.forgotFeedback.textContent = message;
      dom.forgotFeedback.classList.add("profile-popover__feedback--success");
      dom.forgotFeedback.hidden = false;
    }

    function closeForgotModal(restoreFocus) {
      if (dom.forgotDialog && dom.forgotDialog.open) {
        dom.forgotDialog.close();
      }
      setForgotFeedback("");
      if (restoreFocus && dom.btnForgotPassword) {
        dom.btnForgotPassword.focus();
      }
    }

    if (dom.btnForgotPassword && dom.forgotDialog) {
      dom.btnForgotPassword.addEventListener("click", function () {
        setForgotFeedback("");
        if (dom.inputForgotEmail) {
          dom.inputForgotEmail.value =
            dom.inputAuthEmail && dom.inputAuthEmail.value.trim()
              ? dom.inputAuthEmail.value.trim()
              : "";
        }
        dom.forgotDialog.showModal();
        if (dom.inputForgotEmail) dom.inputForgotEmail.focus();
      });
      dom.btnCloseForgotModal.addEventListener("click", function () {
        closeForgotModal(true);
      });
      dom.btnCancelForgotModal.addEventListener("click", function () {
        closeForgotModal(true);
      });
      dom.forgotDialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeForgotModal(true);
      });
      dom.forgotDialog.addEventListener("click", function (event) {
        if (event.target === dom.forgotDialog) closeForgotModal(true);
      });
      if (dom.forgotForm) {
        dom.forgotForm.addEventListener("submit", function (event) {
          event.preventDefault();
          const emailVal = dom.inputForgotEmail ? dom.inputForgotEmail.value.trim() : "";
          setForgotFeedback(
            emailVal
              ? t("forgotEmailGuidanceWithEmail", { email: emailVal })
              : t("forgotEmailGuidanceNoEmail")
          );
        });
      }
    }

    // Autenticação: Tela de Login e Cadastro
    function setAuthMode(mode) {
      authMode = mode === "register" ? "register" : "login";
      const isRegister = authMode === "register";
      if (dom.tabAuthLogin) dom.tabAuthLogin.setAttribute("aria-selected", String(!isRegister));
      if (dom.tabAuthRegister) dom.tabAuthRegister.setAttribute("aria-selected", String(isRegister));
      if (dom.authFieldNome) dom.authFieldNome.hidden = !isRegister;
      if (dom.forgotPasswordRow) dom.forgotPasswordRow.hidden = isRegister;
      if (dom.btnSubmitAuth) {
        dom.btnSubmitAuth.textContent = isRegister ? t("authBtnRegister") : t("authBtnLogin");
      }
      if (dom.errorAuth) dom.errorAuth.textContent = "";
    }

    if (dom.tabAuthLogin) dom.tabAuthLogin.addEventListener("click", function () { setAuthMode("login"); });
    if (dom.tabAuthRegister) dom.tabAuthRegister.addEventListener("click", function () { setAuthMode("register"); });

    if (dom.authForm) {
      dom.authForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const email = dom.inputAuthEmail.value.trim();
        const senha = dom.inputAuthSenha.value;
        const nome = dom.inputAuthNome ? dom.inputAuthNome.value.trim() : "";

        if (!email || !senha || (authMode === "register" && !nome)) {
          dom.errorAuth.textContent = t("authErrRequired");
          return;
        }

        const endpoint = authMode === "register" ? "/cadastro" : "/login";
        const body = authMode === "register"
          ? { nome: nome, email: email, senha: senha }
          : { email: email, senha: senha };

        try {
          const response = await fetch(AUTH_API_URL + endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
          });
          const payload = await response.json().catch(function () { return {}; });

          if (!response.ok) {
            dom.errorAuth.textContent = payload.error || t("authErrGeneric");
            return;
          }

          writeStorage(STORAGE_KEYS.user, JSON.stringify(payload));
          showAppForUser(payload);
          const roleText = payload.perfil === "coordenador" ? t("roleCoord") : t("roleProf");
          showToast(
            t(authMode === "register" ? "authToastRegister" : "authToastWelcome", {
              name: payload.nome,
              role: roleText
            })
          );
        } catch (_err) {
          dom.errorAuth.textContent = t("authErrConnection");
        }
      });
    }

    dom.shiftTabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectShift(btn.dataset.shiftTab, false);
      });
      btn.addEventListener("keydown", function (event) {
        const tabs = Array.from(dom.shiftTabButtons);
        const currentIdx = tabs.indexOf(event.currentTarget);
        if (currentIdx === -1) return;
        let nextIdx = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          nextIdx = (currentIdx + 1) % tabs.length;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          nextIdx = 0;
        } else if (event.key === "End") {
          nextIdx = tabs.length - 1;
        }
        if (nextIdx !== null) {
          event.preventDefault();
          selectShift(tabs[nextIdx].dataset.shiftTab, true);
        }
      });
    });

    dom.statusFilterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const selected = btn.dataset.statusFilter;
        if (activeStatusFilter === selected) return;
        activeStatusFilter = selected;
        dom.statusFilterButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.dataset.statusFilter === activeStatusFilter));
        });
        renderSchedule();
        announce(t("filterAppliedAnnounce", { label: btn.textContent.trim() }));
      });
    });

    if (dom.inputDateAgenda) {
      dom.inputDateAgenda.addEventListener("change", function () {
        if (dom.inputDateAgenda.value) selectDate(dom.inputDateAgenda.value);
      });
    }
    if (dom.btnPrevDay) {
      dom.btnPrevDay.addEventListener("click", function () {
        stepDate(-1);
      });
    }
    if (dom.btnNextDay) {
      dom.btnNextDay.addEventListener("click", function () {
        stepDate(1);
      });
    }
    if (dom.btnToday) {
      dom.btnToday.addEventListener("click", function () {
        selectDate(getTodayDateString());
      });
    }

    renderWeekStrip();
    await loadScheduleFromApi();
    renderLabTabs();
    renderSchedule();

    // Verifica se já existe usuário salvo
    let loggedUser = null;
    try {
      const savedUserRaw = readStorage(STORAGE_KEYS.user);
      if (savedUserRaw) loggedUser = JSON.parse(savedUserRaw);
    } catch (_err) {}

    if (loggedUser && loggedUser.perfil) {
      showAppForUser(loggedUser);
    } else {
      showLoginScreen();
    }
  }

  init();
})();