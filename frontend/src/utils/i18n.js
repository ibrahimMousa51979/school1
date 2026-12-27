// Additional UI languages (French, Spanish, German).
// The interface strings are written as Arabic/English pairs in the components;
// for fr/es/de the English text is rendered and then translated through this
// dictionary. Any string not in the dictionary stays in English (fallback).
// Entries: [English, French, Spanish, German]
const entries = [
  ["Language", "Langue", "Idioma", "Sprache"],
  ["Sign in", "Se connecter", "Iniciar sesión", "Anmelden"],
  ["Log out", "Se déconnecter", "Cerrar sesión", "Abmelden"],
  ["Chat", "Discussion", "Chat", "Chat"],
  ["Change password", "Changer le mot de passe", "Cambiar contraseña", "Passwort ändern"],
  ["Upload profile photo", "Téléverser une photo de profil", "Subir foto de perfil", "Profilfoto hochladen"],
  ["Take photo with camera", "Prendre une photo avec la caméra", "Tomar foto con la cámara", "Foto mit Kamera aufnehmen"],
  ["Account menu", "Menu du compte", "Menú de la cuenta", "Kontomenü"],
  ["School Portal", "Portail de l'école", "Portal escolar", "Schulportal"],
  ["Welcome", "Bienvenue", "Bienvenidos", "Willkommen"],
  ["Contact the school", "Contacter l'école", "Contactar con la escuela", "Schule kontaktieren"],
  ["Email", "E-mail", "Correo electrónico", "E-Mail"],
  ["Password", "Mot de passe", "Contraseña", "Passwort"],
  ["Forgot password?", "Mot de passe oublié ?", "¿Olvidaste tu contraseña?", "Passwort vergessen?"],
  ["Overview", "Aperçu", "Resumen", "Übersicht"],
  ["Stages", "Niveaux", "Etapas", "Stufen"],
  ["Stage", "Niveau", "Etapa", "Stufe"],
  ["Classes", "Classes", "Clases", "Klassen"],
  ["Class", "Classe", "Clase", "Klasse"],
  ["Students", "Élèves", "Estudiantes", "Schüler"],
  ["Student", "Élève", "Estudiante", "Schüler"],
  ["Parents / Guardians", "Parents / Tuteurs", "Padres / Tutores", "Eltern / Erziehungsberechtigte"],
  ["Guardians", "Tuteurs", "Tutores", "Erziehungsberechtigte"],
  ["Guardian", "Tuteur", "Tutor", "Erziehungsberechtigter"],
  ["Teachers", "Enseignants", "Profesores", "Lehrer"],
  ["Teacher", "Enseignant", "Profesor", "Lehrer"],
  ["Supervisors", "Superviseurs", "Supervisores", "Aufsichtspersonen"],
  ["Supervisor", "Superviseur", "Supervisor", "Aufsichtsperson"],
  ["School Principal", "Directeur / Directrice de l'école", "Director/a de la escuela", "Schulleiter/in"],
  ["Staff Accounts", "Comptes du personnel", "Cuentas del personal", "Mitarbeiterkonten"],
  ["Staff", "Personnel", "Personal", "Personal"],
  ["Subjects", "Matières", "Asignaturas", "Fächer"],
  ["Subject", "Matière", "Asignatura", "Fach"],
  ["Teaching Assignments", "Affectations des enseignants", "Asignaciones docentes", "Lehraufträge"],
  ["Timetable", "Emploi du temps", "Horario", "Stundenplan"],
  ["Exams", "Examens", "Exámenes", "Prüfungen"],
  ["Exam", "Examen", "Examen", "Prüfung"],
  ["Marks", "Notes", "Calificaciones", "Noten"],
  ["Student Attendance", "Présence des élèves", "Asistencia de estudiantes", "Anwesenheit der Schüler"],
  ["Attendance", "Présence", "Asistencia", "Anwesenheit"],
  ["Buses & Routes", "Bus et itinéraires", "Autobuses y rutas", "Busse und Routen"],
  ["Accounting", "Comptabilité", "Contabilidad", "Buchhaltung"],
  ["Payments", "Paiements", "Pagos", "Zahlungen"],
  ["Payment", "Paiement", "Pago", "Zahlung"],
  ["SAP Integration", "Intégration SAP", "Integración SAP", "SAP-Integration"],
  ["Announcements", "Annonces", "Anuncios", "Ankündigungen"],
  ["Announcement", "Annonce", "Anuncio", "Ankündigung"],
  ["Tests (Google Forms)", "Tests (Google Forms)", "Pruebas (Google Forms)", "Tests (Google Forms)"],
  ["Tests", "Tests", "Pruebas", "Tests"],
  ["Test", "Test", "Prueba", "Test"],
  ["Academic Calendar", "Calendrier académique", "Calendario académico", "Akademischer Kalender"],
  ["Calendar", "Calendrier", "Calendario", "Kalender"],
  ["Behavior Tracker", "Suivi du comportement", "Seguimiento de conducta", "Verhaltensverfolgung"],
  ["Behavior", "Comportement", "Conducta", "Verhalten"],
  ["Documents", "Documents", "Documentos", "Dokumente"],
  ["Document", "Document", "Documento", "Dokument"],
  ["Audit Log", "Journal d'audit", "Registro de auditoría", "Prüfprotokoll"],
  ["Visitors & Security", "Visiteurs et sécurité", "Visitantes y seguridad", "Besucher und Sicherheit"],
  ["School Nursing", "Infirmerie scolaire", "Enfermería escolar", "Schulkrankenpflege"],
  ["Nursing", "Infirmerie", "Enfermería", "Krankenpflege"],
  ["Facilities & Equipment", "Installations et équipements", "Instalaciones y equipamiento", "Einrichtungen und Ausstattung"],
  ["School Chat", "Discussion de l'école", "Chat escolar", "Schulchat"],
  ["School sections", "Sections de l'école", "Secciones de la escuela", "Schulbereiche"],
  ["Open section", "Ouvrir la section", "Abrir sección", "Bereich öffnen"],
  ["School Management", "Gestion de l'école", "Gestión escolar", "Schulverwaltung"],
  ["Loading school data...", "Chargement des données...", "Cargando datos...", "Schuldaten werden geladen..."],
  ["Loading...", "Chargement...", "Cargando...", "Wird geladen..."],
  ["Saving...", "Enregistrement...", "Guardando...", "Wird gespeichert..."],
  ["Saved successfully.", "Enregistré avec succès.", "Guardado correctamente.", "Erfolgreich gespeichert."],
  ["No records yet.", "Aucun enregistrement.", "Sin registros todavía.", "Noch keine Einträge."],
  ["Choose...", "Choisir...", "Elegir...", "Auswählen..."],
  ["All", "Tous", "Todos", "Alle"],
  ["Name", "Nom", "Nombre", "Name"],
  ["Full name", "Nom complet", "Nombre completo", "Vollständiger Name"],
  ["First name", "Prénom", "Nombre", "Vorname"],
  ["Middle name", "Deuxième prénom", "Segundo nombre", "Zweiter Vorname"],
  ["Last name", "Nom de famille", "Apellido", "Nachname"],
  ["Phone", "Téléphone", "Teléfono", "Telefon"],
  ["Address", "Adresse", "Dirección", "Adresse"],
  ["Date", "Date", "Fecha", "Datum"],
  ["Date of birth", "Date de naissance", "Fecha de nacimiento", "Geburtsdatum"],
  ["Gender", "Sexe", "Género", "Geschlecht"],
  ["Female", "Femme", "Femenino", "Weiblich"],
  ["Male", "Homme", "Masculino", "Männlich"],
  ["Unspecified", "Non précisé", "No especificado", "Nicht angegeben"],
  ["Status", "Statut", "Estado", "Status"],
  ["Active", "Actif", "Activo", "Aktiv"],
  ["Inactive", "Inactif", "Inactivo", "Inaktiv"],
  ["Description", "Description", "Descripción", "Beschreibung"],
  ["Code", "Code", "Código", "Code"],
  ["Order", "Ordre", "Orden", "Reihenfolge"],
  ["Room", "Salle", "Aula", "Raum"],
  ["Capacity", "Capacité", "Capacidad", "Kapazität"],
  ["Section", "Section", "Sección", "Abschnitt"],
  ["Academic year", "Année académique", "Año académico", "Schuljahr"],
  ["Year", "Année", "Año", "Jahr"],
  ["Term", "Trimestre", "Trimestre", "Trimester"],
  ["Type", "Type", "Tipo", "Typ"],
  ["Category", "Catégorie", "Categoría", "Kategorie"],
  ["Amount", "Montant", "Importe", "Betrag"],
  ["Total", "Total", "Total", "Gesamt"],
  ["Action", "Action", "Acción", "Aktion"],
  ["Role", "Rôle", "Rol", "Rolle"],
  ["Day", "Jour", "Día", "Tag"],
  ["Add stage", "Ajouter un niveau", "Añadir etapa", "Stufe hinzufügen"],
  ["Add class", "Ajouter une classe", "Añadir clase", "Klasse hinzufügen"],
  ["Enroll student", "Inscrire l'élève", "Inscribir estudiante", "Schüler einschreiben"],
  ["Admission no.", "N° d'admission", "N.º de admisión", "Aufnahmenummer"],
  ["Photo", "Photo", "Foto", "Foto"],
  ["Upload photo", "Téléverser une photo", "Subir foto", "Foto hochladen"],
  ["Upload", "Téléverser", "Subir", "Hochladen"],
  ["Take a photo", "Prendre une photo", "Tomar una foto", "Foto aufnehmen"],
  ["Capture photo", "Capturer la photo", "Capturar foto", "Foto aufnehmen"],
  ["Cancel", "Annuler", "Cancelar", "Abbrechen"],
  ["Close", "Fermer", "Cerrar", "Schließen"],
  ["Delete", "Supprimer", "Eliminar", "Löschen"],
  ["Edit", "Modifier", "Editar", "Bearbeiten"],
  ["Save changes", "Enregistrer", "Guardar cambios", "Änderungen speichern"],
  ["Add item", "Ajouter un article", "Añadir artículo", "Artikel hinzufügen"],
  ["Item name", "Nom de l'article", "Nombre del artículo", "Artikelname"],
  ["Item", "Article", "Artículo", "Artikel"],
  ["Quantity", "Quantité", "Cantidad", "Menge"],
  ["Qty", "Qté", "Cant.", "Anz."],
  ["Condition", "État", "Estado", "Zustand"],
  ["Location", "Emplacement", "Ubicación", "Standort"],
  ["Responsible person", "Responsable", "Responsable", "Verantwortliche Person"],
  ["Responsible", "Responsable", "Responsable", "Verantwortlich"],
  ["Notes", "Notes", "Notas", "Notizen"],
  ["Sports & field", "Sport et terrain", "Deporte y campo", "Sport und Spielfeld"],
  ["Chemistry lab", "Laboratoire de chimie", "Laboratorio de química", "Chemielabor"],
  ["Physics lab", "Laboratoire de physique", "Laboratorio de física", "Physiklabor"],
  ["Music", "Musique", "Música", "Musik"],
  ["Other", "Autre", "Otro", "Sonstiges"],
  ["Excellent", "Excellent", "Excelente", "Ausgezeichnet"],
  ["Good", "Bon", "Bueno", "Gut"],
  ["Needs maintenance", "Entretien nécessaire", "Necesita mantenimiento", "Wartung nötig"],
  ["Damaged", "Endommagé", "Dañado", "Beschädigt"],
  ["Out of service", "Hors service", "Fuera de servicio", "Außer Betrieb"],
  ["Show all", "Tout afficher", "Mostrar todo", "Alle anzeigen"],
  ["Fees", "Frais", "Cuotas", "Gebühren"],
  ["Fees status", "État des frais", "Estado de cuotas", "Gebührenstatus"],
  ["Paid in full", "Payé intégralement", "Pagado totalmente", "Vollständig bezahlt"],
  ["Partially paid", "Partiellement payé", "Pagado parcialmente", "Teilweise bezahlt"],
  ["Unpaid", "Impayé", "Sin pagar", "Unbezahlt"],
  ["Paid", "Payé", "Pagado", "Bezahlt"],
  ["No invoice yet", "Pas encore de facture", "Sin factura todavía", "Noch keine Rechnung"],
  ["No invoice", "Pas de facture", "Sin factura", "Keine Rechnung"],
  ["Invoice", "Facture", "Factura", "Rechnung"],
  ["Invoices", "Factures", "Facturas", "Rechnungen"],
  ["School uniform", "Uniforme scolaire", "Uniforme escolar", "Schuluniform"],
  ["Uniform", "Uniforme", "Uniforme", "Uniform"],
  ["Uniform received?", "Uniforme reçu ?", "¿Uniforme recibido?", "Uniform erhalten?"],
  ["Uniform size", "Taille de l'uniforme", "Talla del uniforme", "Uniformgröße"],
  ["Received", "Reçu", "Recibido", "Erhalten"],
  ["Not received", "Non reçu", "No recibido", "Nicht erhalten"],
  ["Mark uniform received", "Marquer l'uniforme comme reçu", "Marcar uniforme recibido", "Uniform als erhalten markieren"],
  ["Undo received", "Annuler la réception", "Deshacer recepción", "Erhalt rückgängig"],
  ["Uniform action", "Action uniforme", "Acción uniforme", "Uniform-Aktion"],
  ["Parent Portal", "Portail des parents", "Portal de padres", "Elternportal"],
  ["My students", "Mes élèves", "Mis estudiantes", "Meine Schüler"],
  ["Online Payment", "Paiement en ligne", "Pago en línea", "Online-Zahlung"],
  ["Exam marks", "Notes d'examen", "Calificaciones de examen", "Prüfungsnoten"],
  ["Present", "Présent", "Presente", "Anwesend"],
  ["Absent", "Absent", "Ausente", "Abwesend"],
  ["Late", "En retard", "Tarde", "Verspätet"],
  ["Excused", "Excusé", "Justificado", "Entschuldigt"],
  ["System Admin", "Admin système", "Administrador del sistema", "Systemadministrator"],
  ["School Principal", "Directeur / Directrice de l'école", "Director/a de la escuela", "Schulleiter/in"],
  ["Principal", "Directeur", "Director", "Schulleiter"],
  ["Vice Principal", "Directeur adjoint", "Subdirector", "Stellvertretender Schulleiter"],
  ["Parent", "Parent", "Padre/Madre", "Elternteil"],
  ["Nurse", "Infirmier(ère)", "Enfermero/a", "Krankenpfleger/in"],
  ["Security", "Sécurité", "Seguridad", "Sicherheit"],
  ["Driver", "Chauffeur", "Conductor", "Fahrer"],
  ["Bus Supervisor", "Surveillant de bus", "Supervisor de autobús", "Busaufsicht"],
  ["Floor Supervisor", "Surveillant d'étage", "Supervisor de planta", "Etagenaufsicht"],
  ["Transport Manager", "Responsable transport", "Gerente de transporte", "Transportleiter"],
  ["Accountant", "Comptable", "Contador", "Buchhalter"],
  ["Accounting Manager", "Chef comptable", "Gerente de contabilidad", "Buchhaltungsleiter"],
  ["Receptionist", "Réceptionniste", "Recepcionista", "Empfang"],
  ["Cleaner", "Agent d'entretien", "Limpiador", "Reinigungskraft"],
  ["Bus", "Bus", "Autobús", "Bus"],
  ["Route", "Itinéraire", "Ruta", "Route"],
  ["Income", "Revenu", "Ingreso", "Einnahme"],
  ["Expense", "Dépense", "Gasto", "Ausgabe"],
  ["Cash", "Espèces", "Efectivo", "Bar"],
  ["Card", "Carte", "Tarjeta", "Karte"],
  ["Bank transfer", "Virement bancaire", "Transferencia bancaria", "Banküberweisung"],
  ["Overdue", "En retard", "Vencido", "Überfällig"],
  ["Pending", "En attente", "Pendiente", "Ausstehend"],
  ["Cancelled", "Annulé", "Cancelado", "Storniert"],
  ["Title", "Titre", "Título", "Titel"],
  ["Send message", "Envoyer le message", "Enviar mensaje", "Nachricht senden"],
  ["Type a message...", "Écrivez un message...", "Escribe un mensaje...", "Nachricht schreiben..."],
  ["Conversations", "Conversations", "Conversaciones", "Gespräche"],
  ["Download", "Télécharger", "Descargar", "Herunterladen"],
  ["Relationship", "Lien de parenté", "Parentesco", "Beziehung"],
  ["Job title", "Poste", "Puesto", "Berufsbezeichnung"],
  ["Staff ID", "ID du personnel", "ID del personal", "Mitarbeiter-ID"],
  ["Department", "Département", "Departamento", "Abteilung"],
  ["Tasks", "Tâches", "Tareas", "Aufgaben"],
  ["Reading", "Lecture", "Lectura", "Lesen"],
  ["Homework", "Devoirs", "Tarea", "Hausaufgaben"],
  ["Class participation", "Participation en classe", "Participación en clase", "Mitarbeit im Unterricht"],
  ["Final exam", "Examen final", "Examen final", "Abschlussprüfung"],
  ["Record payment", "Enregistrer le paiement", "Registrar pago", "Zahlung erfassen"],
  ["Purpose", "Objet", "Propósito", "Zweck"],
  ["Hide password", "Masquer le mot de passe", "Ocultar contraseña", "Passwort ausblenden"],
  ["Show password", "Afficher le mot de passe", "Mostrar contraseña", "Passwort anzeigen"],
  ["Reset password", "Réinitialiser le mot de passe", "Restablecer contraseña", "Passwort zurücksetzen"],
  ["Confirm password", "Confirmer le mot de passe", "Confirmar contraseña", "Passwort bestätigen"],
  ["Back to sign in", "Retour à la connexion", "Volver a iniciar sesión", "Zurück zur Anmeldung"],
  ["Graduated", "Diplômé", "Graduado", "Absolvent"],
  ["Withdrawn", "Retiré", "Retirado", "Abgemeldet"],
  ["Transferred", "Transféré", "Trasladado", "Versetzt"],
  ["Inside", "À l'intérieur", "Dentro", "Drinnen"],
  ["Checked out", "Sorti", "Salió", "Ausgecheckt"],
  ["Manual", "Manuel", "Manual", "Manuell"],
  ["No", "Non", "No", "Nein"],
  ["Yes", "Oui", "Sí", "Ja"],
  ["Bus fleet", "Flotte de bus", "Flota de autobuses", "Busflotte"],
  ["Unpaid invoices", "Factures impayées", "Facturas sin pagar", "Unbezahlte Rechnungen"],
  ["items", "articles", "artículos", "Artikel"],
  ["Notifications", "Notifications", "Notificaciones", "Benachrichtigungen"],
  ["Mark all as read", "Tout marquer comme lu", "Marcar todo como leído", "Alle als gelesen markieren"],
  ["No notifications yet.", "Aucune notification.", "Sin notificaciones todavía.", "Noch keine Benachrichtigungen."],
  ["Unread", "Non lu", "No leído", "Ungelesen"],
  ["Search", "Rechercher", "Buscar", "Suchen"],
  ["Search students, staff, sections...", "Rechercher élèves, personnel, sections...", "Buscar estudiantes, personal, secciones...", "Schüler, Personal, Bereiche suchen..."],
  ["No results found.", "Aucun résultat.", "Sin resultados.", "Keine Ergebnisse."],
  ["Searching...", "Recherche...", "Buscando...", "Suche läuft..."],
  ["Select all pending", "Tout sélectionner", "Seleccionar pendientes", "Alle ausstehenden auswählen"],
  ["Clear selection", "Effacer la sélection", "Borrar selección", "Auswahl aufheben"],
  ["Refresh", "Actualiser", "Actualizar", "Aktualisieren"],
  ["Not configured", "Non configuré", "No configurado", "Nicht konfiguriert"],
  ["Configured — not tested yet", "Configuré — pas encore testé", "Configurado — aún no probado", "Konfiguriert — noch nicht getestet"],
  ["Test SAP connection", "Tester la connexion SAP", "Probar conexión SAP", "SAP-Verbindung testen"],
  ["Export selected", "Exporter la sélection", "Exportar seleccionados", "Ausgewählte exportieren"],
];

const langIndex = { fr: 1, es: 2, de: 3 };

// ---------------------------------------------------------------------------
// World languages. Arabic and English are written directly in the
// components (full coverage). French/Spanish/German use the large dictionary
// above. The languages in coreTranslations have the main navigation/search
// strings translated; every other listed language is selectable (native name,
// correct text direction and date locale) and falls back to English text
// until its dictionary entries are added below — add a language code with
// translations aligned to coreKeys to extend coverage, no other code changes.
// ---------------------------------------------------------------------------
export const languageOptions = [{"code": "ar", "native": "العربية", "english": "Arabic", "locale": "ar-AE", "rtl": true}, {"code": "en", "native": "English", "english": "English", "locale": "en-US", "rtl": false}, {"code": "fr", "native": "Français", "english": "French", "locale": "fr-FR", "rtl": false}, {"code": "es", "native": "Español", "english": "Spanish", "locale": "es-ES", "rtl": false}, {"code": "de", "native": "Deutsch", "english": "German", "locale": "de-DE", "rtl": false}, {"code": "it", "native": "Italiano", "english": "Italian", "locale": "it-IT", "rtl": false}, {"code": "pt", "native": "Português", "english": "Portuguese", "locale": "pt-PT", "rtl": false}, {"code": "nl", "native": "Nederlands", "english": "Dutch", "locale": "nl-NL", "rtl": false}, {"code": "ru", "native": "Русский", "english": "Russian", "locale": "ru-RU", "rtl": false}, {"code": "uk", "native": "Українська", "english": "Ukrainian", "locale": "uk-UA", "rtl": false}, {"code": "pl", "native": "Polski", "english": "Polish", "locale": "pl-PL", "rtl": false}, {"code": "cs", "native": "Čeština", "english": "Czech", "locale": "cs-CZ", "rtl": false}, {"code": "sk", "native": "Slovenčina", "english": "Slovak", "locale": "sk-SK", "rtl": false}, {"code": "hu", "native": "Magyar", "english": "Hungarian", "locale": "hu-HU", "rtl": false}, {"code": "ro", "native": "Română", "english": "Romanian", "locale": "ro-RO", "rtl": false}, {"code": "bg", "native": "Български", "english": "Bulgarian", "locale": "bg-BG", "rtl": false}, {"code": "el", "native": "Ελληνικά", "english": "Greek", "locale": "el-GR", "rtl": false}, {"code": "tr", "native": "Türkçe", "english": "Turkish", "locale": "tr-TR", "rtl": false}, {"code": "fa", "native": "فارسی", "english": "Persian", "locale": "fa-IR", "rtl": true}, {"code": "ur", "native": "اردو", "english": "Urdu", "locale": "ur-PK", "rtl": true}, {"code": "hi", "native": "हिन्दी", "english": "Hindi", "locale": "hi-IN", "rtl": false}, {"code": "bn", "native": "বাংলা", "english": "Bengali", "locale": "bn-BD", "rtl": false}, {"code": "ta", "native": "தமிழ்", "english": "Tamil", "locale": "ta-IN", "rtl": false}, {"code": "te", "native": "తెలుగు", "english": "Telugu", "locale": "te-IN", "rtl": false}, {"code": "ml", "native": "മലയാളം", "english": "Malayalam", "locale": "ml-IN", "rtl": false}, {"code": "kn", "native": "ಕನ್ನಡ", "english": "Kannada", "locale": "kn-IN", "rtl": false}, {"code": "mr", "native": "मराठी", "english": "Marathi", "locale": "mr-IN", "rtl": false}, {"code": "pa", "native": "ਪੰਜਾਬੀ", "english": "Punjabi", "locale": "pa-IN", "rtl": false}, {"code": "gu", "native": "ગુજરાતી", "english": "Gujarati", "locale": "gu-IN", "rtl": false}, {"code": "zh", "native": "中文", "english": "Chinese", "locale": "zh-CN", "rtl": false}, {"code": "ja", "native": "日本語", "english": "Japanese", "locale": "ja-JP", "rtl": false}, {"code": "ko", "native": "한국어", "english": "Korean", "locale": "ko-KR", "rtl": false}, {"code": "th", "native": "ไทย", "english": "Thai", "locale": "th-TH", "rtl": false}, {"code": "vi", "native": "Tiếng Việt", "english": "Vietnamese", "locale": "vi-VN", "rtl": false}, {"code": "id", "native": "Bahasa Indonesia", "english": "Indonesian", "locale": "id-ID", "rtl": false}, {"code": "ms", "native": "Bahasa Melayu", "english": "Malay", "locale": "ms-MY", "rtl": false}, {"code": "fil", "native": "Filipino", "english": "Filipino", "locale": "fil-PH", "rtl": false}, {"code": "sw", "native": "Kiswahili", "english": "Swahili", "locale": "sw-KE", "rtl": false}, {"code": "am", "native": "አማርኛ", "english": "Amharic", "locale": "am-ET", "rtl": false}, {"code": "ha", "native": "Hausa", "english": "Hausa", "locale": "ha-NG", "rtl": false}, {"code": "yo", "native": "Yorùbá", "english": "Yoruba", "locale": "yo-NG", "rtl": false}, {"code": "ig", "native": "Igbo", "english": "Igbo", "locale": "ig-NG", "rtl": false}, {"code": "zu", "native": "isiZulu", "english": "Zulu", "locale": "zu-ZA", "rtl": false}, {"code": "he", "native": "עברית", "english": "Hebrew", "locale": "he-IL", "rtl": true}, {"code": "az", "native": "Azərbaycan", "english": "Azerbaijani", "locale": "az-AZ", "rtl": false}, {"code": "kk", "native": "Қазақша", "english": "Kazakh", "locale": "kk-KZ", "rtl": false}, {"code": "uz", "native": "Oʻzbek", "english": "Uzbek", "locale": "uz-UZ", "rtl": false}, {"code": "ka", "native": "ქართული", "english": "Georgian", "locale": "ka-GE", "rtl": false}, {"code": "hy", "native": "Հայերեն", "english": "Armenian", "locale": "hy-AM", "rtl": false}, {"code": "sr", "native": "Српски", "english": "Serbian", "locale": "sr-RS", "rtl": false}, {"code": "hr", "native": "Hrvatski", "english": "Croatian", "locale": "hr-HR", "rtl": false}, {"code": "bs", "native": "Bosanski", "english": "Bosnian", "locale": "bs-BA", "rtl": false}, {"code": "sq", "native": "Shqip", "english": "Albanian", "locale": "sq-AL", "rtl": false}, {"code": "mk", "native": "Македонски", "english": "Macedonian", "locale": "mk-MK", "rtl": false}, {"code": "lt", "native": "Lietuvių", "english": "Lithuanian", "locale": "lt-LT", "rtl": false}, {"code": "lv", "native": "Latviešu", "english": "Latvian", "locale": "lv-LV", "rtl": false}, {"code": "et", "native": "Eesti", "english": "Estonian", "locale": "et-EE", "rtl": false}, {"code": "fi", "native": "Suomi", "english": "Finnish", "locale": "fi-FI", "rtl": false}, {"code": "sv", "native": "Svenska", "english": "Swedish", "locale": "sv-SE", "rtl": false}, {"code": "da", "native": "Dansk", "english": "Danish", "locale": "da-DK", "rtl": false}, {"code": "no", "native": "Norsk", "english": "Norwegian", "locale": "nb-NO", "rtl": false}, {"code": "is", "native": "Íslenska", "english": "Icelandic", "locale": "is-IS", "rtl": false}, {"code": "ga", "native": "Gaeilge", "english": "Irish", "locale": "ga-IE", "rtl": false}, {"code": "cy", "native": "Cymraeg", "english": "Welsh", "locale": "cy-GB", "rtl": false}, {"code": "mt", "native": "Malti", "english": "Maltese", "locale": "mt-MT", "rtl": false}, {"code": "lb", "native": "Lëtzebuergesch", "english": "Luxembourgish", "locale": "lb-LU", "rtl": false}];
export const supportedLanguages = languageOptions.map((l) => l.code);
const languageByCode = new Map(languageOptions.map((l) => [l.code, l]));
export function isRtlLanguage(language) { return Boolean(languageByCode.get(normalizeLanguage(language))?.rtl); }
export function languageLocale(language) { return languageByCode.get(normalizeLanguage(language))?.locale || "en-US"; }

const coreKeys = ["Language", "Sign in", "Log out", "Chat", "Search", "Search students, staff, sections...", "No results found.", "Overview", "Stages", "Classes", "Students", "Parents / Guardians", "Teachers", "Subjects", "Exams", "Marks", "Attendance", "Accounting", "Payments", "SAP Integration", "Announcements", "Tests", "Calendar", "Documents", "School sections", "Notifications", "Change password", "Email", "Password", "Welcome", "Loading...", "Facilities & Equipment", "School Chat", "Open section"];
const coreTranslations = {"it": ["Lingua", "Accedi", "Esci", "Chat", "Cerca", "Cerca studenti, personale, sezioni...", "Nessun risultato.", "Panoramica", "Livelli", "Classi", "Studenti", "Genitori / Tutori", "Insegnanti", "Materie", "Esami", "Voti", "Presenze", "Contabilità", "Pagamenti", "Integrazione SAP", "Annunci", "Test", "Calendario", "Documenti", "Sezioni della scuola", "Notifiche", "Cambia password", "E-mail", "Password", "Benvenuti", "Caricamento...", "Strutture e attrezzature", "Chat della scuola", "Apri sezione"], "pt": ["Idioma", "Entrar", "Sair", "Chat", "Pesquisar", "Pesquisar alunos, funcionários, seções...", "Nenhum resultado.", "Visão geral", "Etapas", "Turmas", "Alunos", "Pais / Responsáveis", "Professores", "Disciplinas", "Exames", "Notas", "Presença", "Contabilidade", "Pagamentos", "Integração SAP", "Avisos", "Testes", "Calendário", "Documentos", "Seções da escola", "Notificações", "Alterar senha", "E-mail", "Senha", "Bem-vindo", "Carregando...", "Instalações e equipamentos", "Chat da escola", "Abrir seção"], "nl": ["Taal", "Inloggen", "Uitloggen", "Chat", "Zoeken", "Zoek leerlingen, personeel, secties...", "Geen resultaten.", "Overzicht", "Niveaus", "Klassen", "Leerlingen", "Ouders / Voogden", "Leraren", "Vakken", "Examens", "Cijfers", "Aanwezigheid", "Boekhouding", "Betalingen", "SAP-integratie", "Aankondigingen", "Toetsen", "Kalender", "Documenten", "Schoolsecties", "Meldingen", "Wachtwoord wijzigen", "E-mail", "Wachtwoord", "Welkom", "Laden...", "Faciliteiten en apparatuur", "Schoolchat", "Sectie openen"], "ru": ["Язык", "Войти", "Выйти", "Чат", "Поиск", "Поиск учеников, сотрудников, разделов...", "Ничего не найдено.", "Обзор", "Ступени", "Классы", "Ученики", "Родители / Опекуны", "Учителя", "Предметы", "Экзамены", "Оценки", "Посещаемость", "Бухгалтерия", "Платежи", "Интеграция SAP", "Объявления", "Тесты", "Календарь", "Документы", "Разделы школы", "Уведомления", "Изменить пароль", "Электронная почта", "Пароль", "Добро пожаловать", "Загрузка...", "Помещения и оборудование", "Школьный чат", "Открыть раздел"], "uk": ["Мова", "Увійти", "Вийти", "Чат", "Пошук", "Пошук учнів, працівників, розділів...", "Нічого не знайдено.", "Огляд", "Ступені", "Класи", "Учні", "Батьки / Опікуни", "Вчителі", "Предмети", "Іспити", "Оцінки", "Відвідуваність", "Бухгалтерія", "Платежі", "Інтеграція SAP", "Оголошення", "Тести", "Календар", "Документи", "Розділи школи", "Сповіщення", "Змінити пароль", "Електронна пошта", "Пароль", "Ласкаво просимо", "Завантаження...", "Приміщення та обладнання", "Шкільний чат", "Відкрити розділ"], "pl": ["Język", "Zaloguj się", "Wyloguj się", "Czat", "Szukaj", "Szukaj uczniów, pracowników, sekcji...", "Brak wyników.", "Przegląd", "Etapy", "Klasy", "Uczniowie", "Rodzice / Opiekunowie", "Nauczyciele", "Przedmioty", "Egzaminy", "Oceny", "Obecność", "Księgowość", "Płatności", "Integracja SAP", "Ogłoszenia", "Testy", "Kalendarz", "Dokumenty", "Sekcje szkoły", "Powiadomienia", "Zmień hasło", "E-mail", "Hasło", "Witamy", "Ładowanie...", "Obiekty i wyposażenie", "Czat szkolny", "Otwórz sekcję"], "tr": ["Dil", "Giriş yap", "Çıkış yap", "Sohbet", "Ara", "Öğrenci, personel, bölüm ara...", "Sonuç bulunamadı.", "Genel bakış", "Kademeler", "Sınıflar", "Öğrenciler", "Veliler / Vasiler", "Öğretmenler", "Dersler", "Sınavlar", "Notlar", "Devamsızlık", "Muhasebe", "Ödemeler", "SAP Entegrasyonu", "Duyurular", "Testler", "Takvim", "Belgeler", "Okul bölümleri", "Bildirimler", "Şifreyi değiştir", "E-posta", "Şifre", "Hoş geldiniz", "Yükleniyor...", "Tesisler ve Ekipman", "Okul Sohbeti", "Bölümü aç"], "fa": ["زبان", "ورود", "خروج", "گفتگو", "جستجو", "جستجوی دانش‌آموزان، کارکنان، بخش‌ها...", "نتیجه‌ای یافت نشد.", "نمای کلی", "مراحل", "کلاس‌ها", "دانش‌آموزان", "والدین / سرپرستان", "معلمان", "دروس", "امتحانات", "نمرات", "حضور", "حسابداری", "پرداخت‌ها", "یکپارچه‌سازی SAP", "اطلاعیه‌ها", "آزمون‌ها", "تقویم", "اسناد", "بخش‌های مدرسه", "اعلان‌ها", "تغییر رمز عبور", "ایمیل", "رمز عبور", "خوش آمدید", "در حال بارگذاری...", "امکانات و تجهیزات", "گفتگوی مدرسه", "باز کردن بخش"], "ur": ["زبان", "سائن ان", "لاگ آؤٹ", "چیٹ", "تلاش", "طلبہ، عملہ، حصے تلاش کریں...", "کوئی نتیجہ نہیں ملا۔", "جائزہ", "مراحل", "کلاسیں", "طلبہ", "والدین / سرپرست", "اساتذہ", "مضامین", "امتحانات", "نمبر", "حاضری", "اکاؤنٹنگ", "ادائیگیاں", "SAP انضمام", "اعلانات", "ٹیسٹ", "کیلنڈر", "دستاویزات", "اسکول کے حصے", "اطلاعات", "پاس ورڈ تبدیل کریں", "ای میل", "پاس ورڈ", "خوش آمدید", "لوڈ ہو رہا ہے...", "سہولتیں اور سامان", "اسکول چیٹ", "حصہ کھولیں"], "hi": ["भाषा", "साइन इन करें", "लॉग आउट", "चैट", "खोजें", "छात्र, कर्मचारी, अनुभाग खोजें...", "कोई परिणाम नहीं मिला।", "अवलोकन", "चरण", "कक्षाएँ", "छात्र", "माता-पिता / अभिभावक", "शिक्षक", "विषय", "परीक्षाएँ", "अंक", "उपस्थिति", "लेखा", "भुगतान", "SAP एकीकरण", "घोषणाएँ", "परीक्षण", "कैलेंडर", "दस्तावेज़", "विद्यालय अनुभाग", "सूचनाएँ", "पासवर्ड बदलें", "ईमेल", "पासवर्ड", "स्वागत है", "लोड हो रहा है...", "सुविधाएँ और उपकरण", "विद्यालय चैट", "अनुभाग खोलें"], "bn": ["ভাষা", "সাইন ইন", "লগ আউট", "চ্যাট", "খুঁজুন", "শিক্ষার্থী, কর্মী, বিভাগ খুঁজুন...", "কোনো ফলাফল পাওয়া যায়নি।", "সংক্ষিপ্ত বিবরণ", "ধাপসমূহ", "শ্রেণি", "শিক্ষার্থী", "অভিভাবক", "শিক্ষক", "বিষয়", "পরীক্ষা", "নম্বর", "উপস্থিতি", "হিসাবরক্ষণ", "পেমেন্ট", "SAP সংযোগ", "ঘোষণা", "পরীক্ষা (টেস্ট)", "ক্যালেন্ডার", "নথি", "বিদ্যালয়ের বিভাগ", "বিজ্ঞপ্তি", "পাসওয়ার্ড পরিবর্তন", "ইমেল", "পাসওয়ার্ড", "স্বাগতম", "লোড হচ্ছে...", "সুবিধা ও সরঞ্জাম", "বিদ্যালয় চ্যাট", "বিভাগ খুলুন"], "zh": ["语言", "登录", "退出", "聊天", "搜索", "搜索学生、员工、栏目...", "未找到结果。", "概览", "阶段", "班级", "学生", "家长 / 监护人", "教师", "科目", "考试", "成绩", "出勤", "会计", "付款", "SAP 集成", "公告", "测验", "日历", "文件", "学校栏目", "通知", "更改密码", "电子邮箱", "密码", "欢迎", "加载中...", "设施与设备", "学校聊天", "打开栏目"], "ja": ["言語", "サインイン", "ログアウト", "チャット", "検索", "生徒・職員・セクションを検索...", "結果が見つかりません。", "概要", "段階", "クラス", "生徒", "保護者", "教師", "科目", "試験", "成績", "出席", "会計", "支払い", "SAP連携", "お知らせ", "テスト", "カレンダー", "書類", "学校セクション", "通知", "パスワード変更", "メール", "パスワード", "ようこそ", "読み込み中...", "施設・設備", "学校チャット", "セクションを開く"], "ko": ["언어", "로그인", "로그아웃", "채팅", "검색", "학생, 직원, 섹션 검색...", "결과가 없습니다.", "개요", "단계", "학급", "학생", "학부모 / 보호자", "교사", "과목", "시험", "성적", "출석", "회계", "결제", "SAP 연동", "공지사항", "시험(테스트)", "달력", "문서", "학교 섹션", "알림", "비밀번호 변경", "이메일", "비밀번호", "환영합니다", "로딩 중...", "시설 및 장비", "학교 채팅", "섹션 열기"], "th": ["ภาษา", "เข้าสู่ระบบ", "ออกจากระบบ", "แชท", "ค้นหา", "ค้นหานักเรียน บุคลากร ส่วนต่าง ๆ...", "ไม่พบผลลัพธ์", "ภาพรวม", "ระดับชั้น", "ห้องเรียน", "นักเรียน", "ผู้ปกครอง", "ครู", "วิชา", "การสอบ", "คะแนน", "การเข้าเรียน", "บัญชี", "การชำระเงิน", "การเชื่อมต่อ SAP", "ประกาศ", "แบบทดสอบ", "ปฏิทิน", "เอกสาร", "ส่วนของโรงเรียน", "การแจ้งเตือน", "เปลี่ยนรหัสผ่าน", "อีเมล", "รหัสผ่าน", "ยินดีต้อนรับ", "กำลังโหลด...", "สิ่งอำนวยความสะดวกและอุปกรณ์", "แชทโรงเรียน", "เปิดส่วน"], "vi": ["Ngôn ngữ", "Đăng nhập", "Đăng xuất", "Trò chuyện", "Tìm kiếm", "Tìm học sinh, nhân viên, mục...", "Không tìm thấy kết quả.", "Tổng quan", "Cấp học", "Lớp học", "Học sinh", "Phụ huynh / Người giám hộ", "Giáo viên", "Môn học", "Kỳ thi", "Điểm", "Điểm danh", "Kế toán", "Thanh toán", "Tích hợp SAP", "Thông báo", "Bài kiểm tra", "Lịch", "Tài liệu", "Các mục của trường", "Thông báo mới", "Đổi mật khẩu", "Email", "Mật khẩu", "Chào mừng", "Đang tải...", "Cơ sở vật chất & Thiết bị", "Trò chuyện trường", "Mở mục"], "id": ["Bahasa", "Masuk", "Keluar", "Obrolan", "Cari", "Cari siswa, staf, bagian...", "Tidak ada hasil.", "Ringkasan", "Tingkatan", "Kelas", "Siswa", "Orang tua / Wali", "Guru", "Mata pelajaran", "Ujian", "Nilai", "Kehadiran", "Akuntansi", "Pembayaran", "Integrasi SAP", "Pengumuman", "Tes", "Kalender", "Dokumen", "Bagian sekolah", "Notifikasi", "Ubah kata sandi", "Email", "Kata sandi", "Selamat datang", "Memuat...", "Fasilitas & Peralatan", "Obrolan Sekolah", "Buka bagian"], "ms": ["Bahasa", "Log masuk", "Log keluar", "Sembang", "Cari", "Cari pelajar, kakitangan, bahagian...", "Tiada hasil ditemui.", "Gambaran keseluruhan", "Peringkat", "Kelas", "Pelajar", "Ibu bapa / Penjaga", "Guru", "Subjek", "Peperiksaan", "Markah", "Kehadiran", "Perakaunan", "Pembayaran", "Integrasi SAP", "Pengumuman", "Ujian", "Kalendar", "Dokumen", "Bahagian sekolah", "Pemberitahuan", "Tukar kata laluan", "E-mel", "Kata laluan", "Selamat datang", "Memuatkan...", "Kemudahan & Peralatan", "Sembang Sekolah", "Buka bahagian"], "sw": ["Lugha", "Ingia", "Toka", "Gumzo", "Tafuta", "Tafuta wanafunzi, wafanyakazi, sehemu...", "Hakuna matokeo.", "Muhtasari", "Hatua", "Madarasa", "Wanafunzi", "Wazazi / Walezi", "Walimu", "Masomo", "Mitihani", "Alama", "Mahudhurio", "Uhasibu", "Malipo", "Uunganishaji wa SAP", "Matangazo", "Majaribio", "Kalenda", "Nyaraka", "Sehemu za shule", "Arifa", "Badili nenosiri", "Barua pepe", "Nenosiri", "Karibu", "Inapakia...", "Vifaa na Zana", "Gumzo la Shule", "Fungua sehemu"], "he": ["שפה", "התחברות", "התנתקות", "צ׳אט", "חיפוש", "חיפוש תלמידים, צוות, מדורים...", "לא נמצאו תוצאות.", "סקירה", "שלבים", "כיתות", "תלמידים", "הורים / אפוטרופוסים", "מורים", "מקצועות", "מבחנים", "ציונים", "נוכחות", "הנהלת חשבונות", "תשלומים", "שילוב SAP", "הודעות", "מבדקים", "לוח שנה", "מסמכים", "מדורי בית הספר", "התראות", "שינוי סיסמה", "דוא״ל", "סיסמה", "ברוכים הבאים", "טוען...", "מתקנים וציוד", "צ׳אט בית הספר", "פתיחת מדור"], "el": ["Γλώσσα", "Σύνδεση", "Αποσύνδεση", "Συνομιλία", "Αναζήτηση", "Αναζήτηση μαθητών, προσωπικού, ενοτήτων...", "Δεν βρέθηκαν αποτελέσματα.", "Επισκόπηση", "Βαθμίδες", "Τάξεις", "Μαθητές", "Γονείς / Κηδεμόνες", "Εκπαιδευτικοί", "Μαθήματα", "Εξετάσεις", "Βαθμοί", "Παρουσίες", "Λογιστική", "Πληρωμές", "Ενσωμάτωση SAP", "Ανακοινώσεις", "Τεστ", "Ημερολόγιο", "Έγγραφα", "Ενότητες σχολείου", "Ειδοποιήσεις", "Αλλαγή κωδικού", "Email", "Κωδικός", "Καλώς ήρθατε", "Φόρτωση...", "Εγκαταστάσεις & Εξοπλισμός", "Συνομιλία σχολείου", "Άνοιγμα ενότητας"], "ro": ["Limbă", "Autentificare", "Deconectare", "Chat", "Căutare", "Caută elevi, personal, secțiuni...", "Niciun rezultat.", "Prezentare generală", "Niveluri", "Clase", "Elevi", "Părinți / Tutori", "Profesori", "Materii", "Examene", "Note", "Prezență", "Contabilitate", "Plăți", "Integrare SAP", "Anunțuri", "Teste", "Calendar", "Documente", "Secțiunile școlii", "Notificări", "Schimbă parola", "E-mail", "Parolă", "Bine ați venit", "Se încarcă...", "Facilități și echipamente", "Chat școlar", "Deschide secțiunea"], "cs": ["Jazyk", "Přihlásit se", "Odhlásit se", "Chat", "Hledat", "Hledat žáky, zaměstnance, sekce...", "Žádné výsledky.", "Přehled", "Stupně", "Třídy", "Žáci", "Rodiče / Opatrovníci", "Učitelé", "Předměty", "Zkoušky", "Známky", "Docházka", "Účetnictví", "Platby", "Integrace SAP", "Oznámení", "Testy", "Kalendář", "Dokumenty", "Sekce školy", "Oznámení", "Změnit heslo", "E-mail", "Heslo", "Vítejte", "Načítání...", "Zařízení a vybavení", "Školní chat", "Otevřít sekci"], "hu": ["Nyelv", "Bejelentkezés", "Kijelentkezés", "Csevegés", "Keresés", "Diákok, dolgozók, szakaszok keresése...", "Nincs találat.", "Áttekintés", "Szintek", "Osztályok", "Diákok", "Szülők / Gondviselők", "Tanárok", "Tantárgyak", "Vizsgák", "Osztályzatok", "Jelenlét", "Könyvelés", "Befizetések", "SAP-integráció", "Közlemények", "Tesztek", "Naptár", "Dokumentumok", "Iskolai szakaszok", "Értesítések", "Jelszó módosítása", "E-mail", "Jelszó", "Üdvözöljük", "Betöltés...", "Létesítmények és eszközök", "Iskolai csevegés", "Szakasz megnyitása"], "fi": ["Kieli", "Kirjaudu sisään", "Kirjaudu ulos", "Chat", "Haku", "Hae oppilaita, henkilökuntaa, osioita...", "Ei tuloksia.", "Yleiskatsaus", "Tasot", "Luokat", "Oppilaat", "Vanhemmat / Huoltajat", "Opettajat", "Oppiaineet", "Kokeet", "Arvosanat", "Läsnäolo", "Kirjanpito", "Maksut", "SAP-integraatio", "Ilmoitukset", "Testit", "Kalenteri", "Asiakirjat", "Koulun osiot", "Ilmoitukset", "Vaihda salasana", "Sähköposti", "Salasana", "Tervetuloa", "Ladataan...", "Tilat ja välineet", "Koulun chat", "Avaa osio"], "sv": ["Språk", "Logga in", "Logga ut", "Chatt", "Sök", "Sök elever, personal, avsnitt...", "Inga resultat.", "Översikt", "Nivåer", "Klasser", "Elever", "Föräldrar / Vårdnadshavare", "Lärare", "Ämnen", "Prov", "Betyg", "Närvaro", "Bokföring", "Betalningar", "SAP-integration", "Meddelanden", "Tester", "Kalender", "Dokument", "Skolans avsnitt", "Aviseringar", "Byt lösenord", "E-post", "Lösenord", "Välkommen", "Laddar...", "Lokaler och utrustning", "Skolchatt", "Öppna avsnitt"], "da": ["Sprog", "Log ind", "Log ud", "Chat", "Søg", "Søg elever, personale, sektioner...", "Ingen resultater.", "Oversigt", "Trin", "Klasser", "Elever", "Forældre / Værger", "Lærere", "Fag", "Eksamener", "Karakterer", "Fremmøde", "Regnskab", "Betalinger", "SAP-integration", "Meddelelser", "Test", "Kalender", "Dokumenter", "Skolens sektioner", "Notifikationer", "Skift adgangskode", "E-mail", "Adgangskode", "Velkommen", "Indlæser...", "Faciliteter og udstyr", "Skolechat", "Åbn sektion"]};

export function normalizeLanguage(value) {
  const code = String(value || "ar").toLowerCase().split(/[-_]/)[0];
  return supportedLanguages.includes(code) ? code : "ar";
}

function dictionaryFor(language) {
  const index = langIndex[language];
  if (index) return new Map(entries.map((e) => [e[0], e[index]]));
  const core = coreTranslations[language];
  if (core) return new Map(coreKeys.map((key, i) => [key, core[i]]));
  return null; // English fallback until translations are added.
}

// Translate rendered English UI text. Exact-match only, so user data
// (names, notes) is left untouched; unknown strings stay in English.
export function startUiTranslator(language) {
  const dict = dictionaryFor(language);
  if (!dict || typeof document === "undefined") return () => {};
  const translateText = (node) => {
    const raw = node.nodeValue;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const hit = dict.get(trimmed);
    if (hit && hit !== trimmed) node.nodeValue = raw.replace(trimmed, hit);
  };
  const translateAttrs = (el) => {
    for (const attr of ["placeholder", "title", "aria-label"]) {
      const value = el.getAttribute?.(attr);
      if (value && dict.has(value.trim())) el.setAttribute(attr, dict.get(value.trim()));
    }
  };
  const walk = (root) => {
    if (root.nodeType === Node.TEXT_NODE) { translateText(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (["SCRIPT", "STYLE", "TEXTAREA"].includes(root.tagName)) return;
    translateAttrs(root);
    root.childNodes.forEach(walk);
  };
  walk(document.body);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "characterData") translateText(mutation.target);
      mutation.addedNodes?.forEach(walk);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  return () => observer.disconnect();
}
