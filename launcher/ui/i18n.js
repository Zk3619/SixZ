"use strict";

(() => {
  const languages = [
    ["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["it", "Italiano"],
    ["ru", "Русский"], ["es", "Español"], ["pl", "Polski"], ["pt-BR", "Português (Brasil)"],
    ["tr", "Türkçe"], ["zh-CN", "简体中文"], ["zh-TW", "繁體中文"],
  ];
  const source = [
    "Game", "Local server", "Servers", "Favourites", "Recent", "Console", "Settings", "Search servers",
    "Hide empty", "Hide full", "Refresh", "Server", "Players", "Ping, ms", "Selected server", "Interface",
    "Language", "Follow the system display language, or choose one of the supported languages.", "You",
    "Player name", "Other players see this. It is used the next time you join a server.", "Server lists",
    "Master lists", "History", "Clear history", "Save", "About this launcher", "Installation",
    "Choose your zlarp installation and game folder. Launch output is available in the Console.", "Runtime",
    "Its folder", "Game folder", "Console model", "Mods", "Multiplayer", "Server address", "Chat key",
    "Client scripts", "Reload settings", "Save settings", "What was found", "Start server",
    "Play on this server", "Stop", "Disconnect", "Not connected", "Connecting", "Connected", "Stopped",
    "System (automatic)", "Add", "Remove", "None", "No servers joined yet.",
    "No master list. The server list will be empty.",
  ];
  const translated = {
    de: ["Spiel", "Lokaler Server", "Server", "Favoriten", "Zuletzt", "Konsole", "Einstellungen", "Server suchen", "Leere ausblenden", "Volle ausblenden", "Aktualisieren", "Server", "Spieler", "Ping, ms", "Ausgewählter Server", "Oberfläche", "Sprache", "Systemsprache verwenden oder eine unterstützte Sprache auswählen.", "Du", "Spielername", "Andere Spieler sehen diesen Namen. Er wird bei der nächsten Serververbindung verwendet.", "Serverlisten", "Masterlisten", "Verlauf", "Verlauf löschen", "Speichern", "Über diesen Launcher", "Installation", "Wähle deine zlarp-Installation und den Spielordner. Die Startausgabe findest du in der Konsole.", "Laufzeit", "Ordner", "Spielordner", "Konsolenmodell", "Mods", "Mehrspieler", "Serveradresse", "Chat-Taste", "Clientskripte", "Einstellungen neu laden", "Einstellungen speichern", "Gefunden", "Server starten", "Auf diesem Server spielen", "Stopp", "Trennen", "Nicht verbunden", "Verbindung wird hergestellt", "Verbunden", "Gestoppt", "System (automatisch)", "Hinzufügen", "Entfernen", "Keine", "Noch keinem Server beigetreten.", "Keine Masterliste. Die Serverliste bleibt leer."],
    fr: ["Jeu", "Serveur local", "Serveurs", "Favoris", "Récents", "Console", "Paramètres", "Rechercher des serveurs", "Masquer les serveurs vides", "Masquer les serveurs complets", "Actualiser", "Serveur", "Joueurs", "Ping, ms", "Serveur sélectionné", "Interface", "Langue", "Suivre la langue du système ou choisir une langue prise en charge.", "Vous", "Nom du joueur", "Les autres joueurs voient ce nom. Il sera utilisé lors de votre prochaine connexion.", "Listes de serveurs", "Listes principales", "Historique", "Effacer l’historique", "Enregistrer", "À propos du launcher", "Installation", "Choisissez l’installation zlarp et le dossier du jeu. La sortie de lancement est disponible dans la console.", "Runtime", "Son dossier", "Dossier du jeu", "Modèle de console", "Mods", "Multijoueur", "Adresse du serveur", "Touche de chat", "Scripts client", "Recharger les paramètres", "Enregistrer les paramètres", "Éléments trouvés", "Démarrer le serveur", "Jouer sur ce serveur", "Arrêter", "Déconnecter", "Non connecté", "Connexion…", "Connecté", "Arrêté", "Système (automatique)", "Ajouter", "Supprimer", "Aucun", "Aucun serveur rejoint.", "Aucune liste principale. La liste des serveurs sera vide."],
    it: ["Gioco", "Server locale", "Server", "Preferiti", "Recenti", "Console", "Impostazioni", "Cerca server", "Nascondi vuoti", "Nascondi pieni", "Aggiorna", "Server", "Giocatori", "Ping, ms", "Server selezionato", "Interfaccia", "Lingua", "Segui la lingua del sistema o scegli una lingua supportata.", "Tu", "Nome giocatore", "Gli altri giocatori vedranno questo nome al prossimo accesso a un server.", "Elenchi server", "Elenchi master", "Cronologia", "Cancella cronologia", "Salva", "Informazioni sul launcher", "Installazione", "Scegli l’installazione zlarp e la cartella del gioco. L’output di avvio è disponibile nella Console.", "Runtime", "Cartella", "Cartella del gioco", "Modello console", "Mod", "Multigiocatore", "Indirizzo server", "Tasto chat", "Script client", "Ricarica impostazioni", "Salva impostazioni", "Elementi trovati", "Avvia server", "Gioca su questo server", "Ferma", "Disconnetti", "Non connesso", "Connessione…", "Connesso", "Fermato", "Sistema (automatico)", "Aggiungi", "Rimuovi", "Nessuno", "Non hai ancora visitato server.", "Nessun elenco master. L’elenco server sarà vuoto."],
    ru: ["Игра", "Локальный сервер", "Серверы", "Избранное", "Недавние", "Консоль", "Настройки", "Поиск серверов", "Скрыть пустые", "Скрыть заполненные", "Обновить", "Сервер", "Игроки", "Пинг, мс", "Выбранный сервер", "Интерфейс", "Язык", "Использовать язык системы или выбрать поддерживаемый язык.", "Вы", "Имя игрока", "Другие игроки увидят это имя при следующем подключении к серверу.", "Списки серверов", "Главные списки", "История", "Очистить историю", "Сохранить", "О программе запуска", "Установка", "Выберите установку zlarp и папку игры. Вывод запуска доступен в консоли.", "Среда", "Папка", "Папка игры", "Модель консоли", "Моды", "Сетевая игра", "Адрес сервера", "Клавиша чата", "Скрипты клиента", "Перезагрузить настройки", "Сохранить настройки", "Найдено", "Запустить сервер", "Играть на этом сервере", "Остановить", "Отключиться", "Нет подключения", "Подключение…", "Подключено", "Остановлен", "Система (авто)", "Добавить", "Удалить", "Нет", "Вы ещё не подключались к серверам.", "Главный список отсутствует. Список серверов будет пуст."],
    es: ["Juego", "Servidor local", "Servidores", "Favoritos", "Recientes", "Consola", "Ajustes", "Buscar servidores", "Ocultar vacíos", "Ocultar llenos", "Actualizar", "Servidor", "Jugadores", "Ping, ms", "Servidor seleccionado", "Interfaz", "Idioma", "Usar el idioma del sistema o elegir uno de los idiomas disponibles.", "Tú", "Nombre del jugador", "Los demás jugadores verán este nombre la próxima vez que te conectes.", "Listas de servidores", "Listas maestras", "Historial", "Borrar historial", "Guardar", "Acerca de este launcher", "Instalación", "Elige la instalación de zlarp y la carpeta del juego. La salida de inicio está disponible en la Consola.", "Runtime", "Su carpeta", "Carpeta del juego", "Modelo de consola", "Mods", "Multijugador", "Dirección del servidor", "Tecla del chat", "Scripts del cliente", "Recargar ajustes", "Guardar ajustes", "Encontrado", "Iniciar servidor", "Jugar en este servidor", "Detener", "Desconectar", "Sin conexión", "Conectando…", "Conectado", "Detenido", "Sistema (automático)", "Añadir", "Quitar", "Ninguno", "Todavía no te has unido a ningún servidor.", "No hay lista maestra. La lista de servidores estará vacía."],
    pl: ["Gra", "Serwer lokalny", "Serwery", "Ulubione", "Ostatnie", "Konsola", "Ustawienia", "Szukaj serwerów", "Ukryj puste", "Ukryj pełne", "Odśwież", "Serwer", "Gracze", "Ping, ms", "Wybrany serwer", "Interfejs", "Język", "Użyj języka systemu lub wybierz obsługiwany język.", "Ty", "Nazwa gracza", "Inni gracze zobaczą tę nazwę przy następnym dołączeniu do serwera.", "Listy serwerów", "Listy główne", "Historia", "Wyczyść historię", "Zapisz", "O launcherze", "Instalacja", "Wybierz instalację zlarp i folder gry. Dane uruchomienia są dostępne w Konsoli.", "Runtime", "Folder", "Folder gry", "Model konsoli", "Mody", "Wieloosobowa", "Adres serwera", "Klawisz czatu", "Skrypty klienta", "Wczytaj ustawienia ponownie", "Zapisz ustawienia", "Wykryto", "Uruchom serwer", "Graj na tym serwerze", "Zatrzymaj", "Rozłącz", "Brak połączenia", "Łączenie…", "Połączono", "Zatrzymano", "System (automatycznie)", "Dodaj", "Usuń", "Brak", "Nie dołączono jeszcze do żadnego serwera.", "Brak listy głównej. Lista serwerów będzie pusta."],
    "pt-BR": ["Jogo", "Servidor local", "Servidores", "Favoritos", "Recentes", "Console", "Configurações", "Buscar servidores", "Ocultar vazios", "Ocultar cheios", "Atualizar", "Servidor", "Jogadores", "Ping, ms", "Servidor selecionado", "Interface", "Idioma", "Usar o idioma do sistema ou escolher um idioma compatível.", "Você", "Nome do jogador", "Os outros jogadores verão este nome na próxima vez que você entrar em um servidor.", "Listas de servidores", "Listas mestras", "Histórico", "Limpar histórico", "Salvar", "Sobre este launcher", "Instalação", "Escolha a instalação do zlarp e a pasta do jogo. A saída da inicialização fica disponível no Console.", "Runtime", "Pasta", "Pasta do jogo", "Modelo do console", "Mods", "Multijogador", "Endereço do servidor", "Tecla do chat", "Scripts do cliente", "Recarregar configurações", "Salvar configurações", "Encontrado", "Iniciar servidor", "Jogar neste servidor", "Parar", "Desconectar", "Desconectado", "Conectando…", "Conectado", "Parado", "Sistema (automático)", "Adicionar", "Remover", "Nenhum", "Você ainda não entrou em nenhum servidor.", "Nenhuma lista mestra. A lista de servidores ficará vazia."],
    tr: ["Oyun", "Yerel sunucu", "Sunucular", "Favoriler", "Son", "Konsol", "Ayarlar", "Sunucularda ara", "Boşları gizle", "Dolu olanları gizle", "Yenile", "Sunucu", "Oyuncular", "Ping, ms", "Seçili sunucu", "Arayüz", "Dil", "Sistem dilini kullan veya desteklenen dillerden birini seç.", "Sen", "Oyuncu adı", "Diğer oyuncular bu adı bir sonraki sunucuya katıldığında görür.", "Sunucu listeleri", "Ana listeler", "Geçmiş", "Geçmişi temizle", "Kaydet", "Başlatıcı hakkında", "Kurulum", "zlarp kurulumunu ve oyun klasörünü seç. Başlatma çıktısı Konsol'da bulunur.", "Çalışma zamanı", "Klasörü", "Oyun klasörü", "Konsol modeli", "Modlar", "Çok oyunculu", "Sunucu adresi", "Sohbet tuşu", "İstemci betikleri", "Ayarları yenile", "Ayarları kaydet", "Bulunanlar", "Sunucuyu başlat", "Bu sunucuda oyna", "Durdur", "Bağlantıyı kes", "Bağlı değil", "Bağlanıyor…", "Bağlandı", "Durduruldu", "Sistem (otomatik)", "Ekle", "Kaldır", "Yok", "Henüz bir sunucuya katılmadınız.", "Ana liste yok. Sunucu listesi boş olacak."],
    "zh-CN": ["游戏", "本地服务器", "服务器", "收藏", "最近", "控制台", "设置", "搜索服务器", "隐藏空服务器", "隐藏已满服务器", "刷新", "服务器", "玩家", "延迟（毫秒）", "已选服务器", "界面", "语言", "跟随系统显示语言，或选择一种支持的语言。", "玩家信息", "玩家名称", "其他玩家会在你下次加入服务器时看到此名称。", "服务器列表", "主列表", "历史记录", "清除历史记录", "保存", "关于启动器", "安装", "选择 zlarp 安装目录和游戏目录。启动输出可在控制台查看。", "运行时", "运行时目录", "游戏目录", "主机型号", "模组", "多人游戏", "服务器地址", "聊天按键", "客户端脚本", "重新加载设置", "保存设置", "检测结果", "启动服务器", "加入此服务器", "停止", "断开连接", "未连接", "正在连接…", "已连接", "已停止", "系统（自动）", "添加", "移除", "无", "尚未加入过服务器。", "没有主列表，服务器列表将为空。"],
    "zh-TW": ["遊戲", "本機伺服器", "伺服器", "收藏", "最近", "主控台", "設定", "搜尋伺服器", "隱藏空伺服器", "隱藏已滿伺服器", "重新整理", "伺服器", "玩家", "延遲（毫秒）", "已選伺服器", "介面", "語言", "依照系統顯示語言，或選擇支援的語言。", "玩家資訊", "玩家名稱", "其他玩家會在你下次加入伺服器時看到此名稱。", "伺服器清單", "主清單", "歷史紀錄", "清除歷史紀錄", "儲存", "關於啟動器", "安裝", "選擇 zlarp 安裝目錄與遊戲目錄。啟動輸出可在主控台查看。", "執行階段", "執行階段目錄", "遊戲目錄", "主機型號", "模組", "多人遊戲", "伺服器位址", "聊天按鍵", "用戶端指令碼", "重新載入設定", "儲存設定", "偵測結果", "啟動伺服器", "加入此伺服器", "停止", "中斷連線", "未連線", "正在連線…", "已連線", "已停止", "系統（自動）", "新增", "移除", "無", "尚未加入過伺服器。", "沒有主清單，伺服器清單將為空。"],
  };
  const extra = {
    de: {
      "Display": "Anzeige", "Controls": "Steuerung", "HUD": "HUD", "Memory": "Speicher", "Upscaling": "Upscaling", "Frames": "Frames", "Performance": "Leistung", "Quality": "Qualität", "Shadows": "Schatten", "Textures": "Texturen", "Water": "Wasser", "On": "Ein", "Off": "Aus", "Default": "Standard", "Running": "Läuft", "Ready to start": "Startbereit", "Not ready": "Nicht bereit", "Stop game": "Spiel beenden", "Launch game": "Spiel starten", "Stopped": "Gestoppt", "Stop server": "Server stoppen", "Start server": "Server starten", "Headless clients": "Headless-Clients", "Uptime": "Laufzeit", "Saved.": "Gespeichert.", "Saved and checked.": "Gespeichert und geprüft.", "Running · {players} players · {bots} bots": "Läuft · {players} Spieler · {bots} Bots",
      "No editable settings were found in this configuration.": "Keine bearbeitbaren Einstellungen in dieser Konfiguration gefunden.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Unbekannte Schlüssel, Kommentare und interne Sicherungswerte bleiben beim Speichern erhalten.", "Server files are stored in the SixM profile directory.": "Serverdateien liegen im SixM-Profilordner.", "Start the server to see LAN/VPN addresses.": "Server starten, um LAN-/VPN-Adressen anzuzeigen.", "Start the server to see the local status address.": "Server starten, um die lokale Statusadresse anzuzeigen.",
    },
    fr: {
      "Display": "Affichage", "Controls": "Commandes", "HUD": "HUD", "Memory": "Mémoire", "Upscaling": "Mise à l’échelle", "Frames": "Images", "Performance": "Performances", "Quality": "Qualité", "Shadows": "Ombres", "Textures": "Textures", "Water": "Eau", "On": "Activé", "Off": "Désactivé", "Default": "Par défaut", "Running": "En cours", "Ready to start": "Prêt à démarrer", "Not ready": "Non prêt", "Stop game": "Arrêter le jeu", "Launch game": "Lancer le jeu", "Stopped": "Arrêté", "Stop server": "Arrêter le serveur", "Start server": "Démarrer le serveur", "Headless clients": "Clients sans interface", "Uptime": "Durée", "Saved.": "Enregistré.", "Saved and checked.": "Enregistré et vérifié.", "Running · {players} players · {bots} bots": "En cours · {players} joueurs · {bots} bots",
      "No editable settings were found in this configuration.": "Aucun paramètre modifiable dans cette configuration.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Les clés inconnues, commentaires et valeurs de sauvegarde internes sont conservés.", "Server files are stored in the SixM profile directory.": "Les fichiers serveur sont dans le profil SixM.", "Start the server to see LAN/VPN addresses.": "Démarrez le serveur pour afficher les adresses LAN/VPN.", "Start the server to see the local status address.": "Démarrez le serveur pour afficher l’adresse d’état locale.",
    },
    it: {
      "Display": "Schermo", "Controls": "Comandi", "HUD": "HUD", "Memory": "Memoria", "Upscaling": "Upscaling", "Frames": "Fotogrammi", "Performance": "Prestazioni", "Quality": "Qualità", "Shadows": "Ombre", "Textures": "Texture", "Water": "Acqua", "On": "Attivo", "Off": "Disattivo", "Default": "Predefinito", "Running": "In esecuzione", "Ready to start": "Pronto all’avvio", "Not ready": "Non pronto", "Stop game": "Ferma il gioco", "Launch game": "Avvia il gioco", "Stopped": "Fermo", "Stop server": "Ferma il server", "Start server": "Avvia il server", "Headless clients": "Client senza interfaccia", "Uptime": "Tempo attivo", "Saved.": "Salvato.", "Saved and checked.": "Salvato e verificato.", "Running · {players} players · {bots} bots": "In esecuzione · {players} giocatori · {bots} bot",
      "No editable settings were found in this configuration.": "Nessuna impostazione modificabile trovata.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Chiavi sconosciute, commenti e valori di backup interni vengono conservati.", "Server files are stored in the SixM profile directory.": "I file del server sono nella cartella profilo SixM.", "Start the server to see LAN/VPN addresses.": "Avvia il server per vedere gli indirizzi LAN/VPN.", "Start the server to see the local status address.": "Avvia il server per vedere l’indirizzo di stato locale.",
    },
    ru: {
      "Display": "Изображение", "Controls": "Управление", "HUD": "Интерфейс", "Memory": "Память", "Upscaling": "Масштабирование", "Frames": "Кадры", "Performance": "Производительность", "Quality": "Качество", "Shadows": "Тени", "Textures": "Текстуры", "Water": "Вода", "On": "Вкл.", "Off": "Выкл.", "Default": "По умолчанию", "Running": "Работает", "Ready to start": "Готово к запуску", "Not ready": "Не готово", "Stop game": "Остановить игру", "Launch game": "Запустить игру", "Stopped": "Остановлено", "Stop server": "Остановить сервер", "Start server": "Запустить сервер", "Headless clients": "Клиенты без интерфейса", "Uptime": "Время работы", "Saved.": "Сохранено.", "Saved and checked.": "Сохранено и проверено.", "Running · {players} players · {bots} bots": "Работает · игроков: {players} · ботов: {bots}",
      "No editable settings were found in this configuration.": "В конфигурации нет доступных для изменения параметров.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Неизвестные ключи, комментарии и внутренние резервные значения сохраняются.", "Server files are stored in the SixM profile directory.": "Файлы сервера хранятся в профиле SixM.", "Start the server to see LAN/VPN addresses.": "Запустите сервер, чтобы увидеть адреса LAN/VPN.", "Start the server to see the local status address.": "Запустите сервер, чтобы увидеть локальный адрес состояния.",
    },
    es: {
      "Display": "Pantalla", "Controls": "Controles", "HUD": "HUD", "Memory": "Memoria", "Upscaling": "Reescalado", "Frames": "Fotogramas", "Performance": "Rendimiento", "Quality": "Calidad", "Shadows": "Sombras", "Textures": "Texturas", "Water": "Agua", "On": "Activado", "Off": "Desactivado", "Default": "Predeterminado", "Running": "En ejecución", "Ready to start": "Listo para iniciar", "Not ready": "No está listo", "Stop game": "Detener juego", "Launch game": "Iniciar juego", "Stopped": "Detenido", "Stop server": "Detener servidor", "Start server": "Iniciar servidor", "Headless clients": "Clientes sin interfaz", "Uptime": "Tiempo activo", "Saved.": "Guardado.", "Saved and checked.": "Guardado y verificado.", "Running · {players} players · {bots} bots": "En ejecución · {players} jugadores · {bots} bots",
      "No editable settings were found in this configuration.": "No se encontraron ajustes editables en esta configuración.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Se conservan las claves desconocidas, los comentarios y los valores de respaldo internos.", "Server files are stored in the SixM profile directory.": "Los archivos del servidor se guardan en el perfil de SixM.", "Start the server to see LAN/VPN addresses.": "Inicia el servidor para ver las direcciones LAN/VPN.", "Start the server to see the local status address.": "Inicia el servidor para ver la dirección de estado local.",
    },
    pl: {
      "Display": "Obraz", "Controls": "Sterowanie", "HUD": "HUD", "Memory": "Pamięć", "Upscaling": "Skalowanie", "Frames": "Klatki", "Performance": "Wydajność", "Quality": "Jakość", "Shadows": "Cienie", "Textures": "Tekstury", "Water": "Woda", "On": "Wł.", "Off": "Wył.", "Default": "Domyślne", "Running": "Działa", "Ready to start": "Gotowe do uruchomienia", "Not ready": "Niegotowe", "Stop game": "Zatrzymaj grę", "Launch game": "Uruchom grę", "Stopped": "Zatrzymano", "Stop server": "Zatrzymaj serwer", "Start server": "Uruchom serwer", "Headless clients": "Klienci bez interfejsu", "Uptime": "Czas działania", "Saved.": "Zapisano.", "Saved and checked.": "Zapisano i sprawdzono.", "Running · {players} players · {bots} bots": "Działa · graczy: {players} · botów: {bots}",
      "No editable settings were found in this configuration.": "Nie znaleziono ustawień możliwych do edycji.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Nieznane klucze, komentarze i wewnętrzne kopie zapasowe pozostają zachowane.", "Server files are stored in the SixM profile directory.": "Pliki serwera są w profilu SixM.", "Start the server to see LAN/VPN addresses.": "Uruchom serwer, aby zobaczyć adresy LAN/VPN.", "Start the server to see the local status address.": "Uruchom serwer, aby zobaczyć lokalny adres statusu.",
    },
    "pt-BR": {
      "Display": "Vídeo", "Controls": "Controles", "HUD": "HUD", "Memory": "Memória", "Upscaling": "Upscaling", "Frames": "Quadros", "Performance": "Desempenho", "Quality": "Qualidade", "Shadows": "Sombras", "Textures": "Texturas", "Water": "Água", "On": "Ativado", "Off": "Desativado", "Default": "Padrão", "Running": "Em execução", "Ready to start": "Pronto para iniciar", "Not ready": "Não está pronto", "Stop game": "Parar jogo", "Launch game": "Iniciar jogo", "Stopped": "Parado", "Stop server": "Parar servidor", "Start server": "Iniciar servidor", "Headless clients": "Clientes sem interface", "Uptime": "Tempo ativo", "Saved.": "Salvo.", "Saved and checked.": "Salvo e verificado.", "Running · {players} players · {bots} bots": "Em execução · {players} jogadores · {bots} bots",
      "No editable settings were found in this configuration.": "Nenhuma configuração editável foi encontrada.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Chaves desconhecidas, comentários e valores internos de backup são mantidos ao salvar.", "Server files are stored in the SixM profile directory.": "Os arquivos do servidor ficam no perfil do SixM.", "Start the server to see LAN/VPN addresses.": "Inicie o servidor para ver os endereços LAN/VPN.", "Start the server to see the local status address.": "Inicie o servidor para ver o endereço de status local.",
    },
    tr: {
      "Display": "Görüntü", "Controls": "Kontroller", "HUD": "HUD", "Memory": "Bellek", "Upscaling": "Yükseltme", "Frames": "Kareler", "Performance": "Performans", "Quality": "Kalite", "Shadows": "Gölgeler", "Textures": "Dokular", "Water": "Su", "On": "Açık", "Off": "Kapalı", "Default": "Varsayılan", "Running": "Çalışıyor", "Ready to start": "Başlatmaya hazır", "Not ready": "Hazır değil", "Stop game": "Oyunu durdur", "Launch game": "Oyunu başlat", "Stopped": "Durduruldu", "Stop server": "Sunucuyu durdur", "Start server": "Sunucuyu başlat", "Headless clients": "Arayüzsüz istemciler", "Uptime": "Çalışma süresi", "Saved.": "Kaydedildi.", "Saved and checked.": "Kaydedildi ve doğrulandı.", "Running · {players} players · {bots} bots": "Çalışıyor · {players} oyuncu · {bots} bot",
      "No editable settings were found in this configuration.": "Bu yapılandırmada düzenlenebilir ayar bulunamadı.", "Unrecognized keys, comments and internal backup values are kept when saving.": "Bilinmeyen anahtarlar, yorumlar ve dahili yedek değerler kaydederken korunur.", "Server files are stored in the SixM profile directory.": "Sunucu dosyaları SixM profil klasöründe tutulur.", "Start the server to see LAN/VPN addresses.": "LAN/VPN adreslerini görmek için sunucuyu başlatın.", "Start the server to see the local status address.": "Yerel durum adresini görmek için sunucuyu başlatın.",
    },
    "zh-CN": {
      "Display": "显示", "Controls": "控制", "HUD": "界面", "Memory": "内存", "Upscaling": "超分辨率", "Frames": "帧生成", "Performance": "性能", "Quality": "画质", "Shadows": "阴影", "Textures": "纹理", "Water": "水体", "On": "开启", "Off": "关闭", "Default": "默认", "Running": "运行中", "Ready to start": "已就绪", "Not ready": "未就绪", "Stop game": "停止游戏", "Launch game": "启动游戏", "Stopped": "已停止", "Stop server": "停止服务器", "Start server": "启动服务器", "Headless clients": "无头客户端", "Uptime": "运行时间", "Saved.": "已保存。", "Saved and checked.": "已保存并检查。", "Running · {players} players · {bots} bots": "运行中 · {players} 名玩家 · {bots} 个机器人",
      "No editable settings were found in this configuration.": "此配置中没有可编辑的设置。", "Unrecognized keys, comments and internal backup values are kept when saving.": "保存时会保留无法识别的键、注释和内部备份值。", "Server files are stored in the SixM profile directory.": "服务器文件保存在 SixM 配置目录中。", "Start the server to see LAN/VPN addresses.": "启动服务器后可查看局域网/VPN 地址。", "Start the server to see the local status address.": "启动服务器后可查看本地状态地址。",
    },
    "zh-TW": {
      "Display": "顯示", "Controls": "控制", "HUD": "介面", "Memory": "記憶體", "Upscaling": "超解析度", "Frames": "影格生成", "Performance": "效能", "Quality": "畫質", "Shadows": "陰影", "Textures": "材質", "Water": "水體", "On": "開啟", "Off": "關閉", "Default": "預設", "Running": "執行中", "Ready to start": "已就緒", "Not ready": "未就緒", "Stop game": "停止遊戲", "Launch game": "啟動遊戲", "Stopped": "已停止", "Stop server": "停止伺服器", "Start server": "啟動伺服器", "Headless clients": "無頭用戶端", "Uptime": "執行時間", "Saved.": "已儲存。", "Saved and checked.": "已儲存並檢查。", "Running · {players} players · {bots} bots": "執行中 · {players} 位玩家 · {bots} 個機器人",
      "No editable settings were found in this configuration.": "此設定中沒有可編輯的項目。", "Unrecognized keys, comments and internal backup values are kept when saving.": "儲存時會保留無法辨識的索引鍵、註解與內部備份值。", "Server files are stored in the SixM profile directory.": "伺服器檔案儲存在 SixM 設定檔資料夾。", "Start the server to see LAN/VPN addresses.": "啟動伺服器後即可查看區域網路/VPN 位址。", "Start the server to see the local status address.": "啟動伺服器後即可查看本機狀態位址。",
    },
  };
  const extended = {
    de: {
      "Search name, tag, address or resource": "Name, Tag, Adresse oder Ressource suchen", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Eine Masterliste ist eine Adresse, von der der Launcher Serveradressen liest. Danach fragt er jeden Server direkt nach Name, Spielern und Ping.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "Dies ist die Launcher-Seite in einem Browser. Hier sind Server nicht erreichbar; öffne den SixM-Launcher.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "Wähle deine zlarp-Installation und den Spielordner. Die Startausgabe findest du in der Konsole.", "Use a local installation with the SixM in-game host for multiplayer.": "Verwende für Mehrspieler eine lokale Installation mit dem SixM-Host im Spiel.", "The folder that holds": "Der Ordner mit", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "Leer lassen, um Downloads, Desktop, Games und den Benutzerordner zu durchsuchen.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "Deine eigene Spielkopie. SixM übergibt diesen Ordner nur an die Laufzeit und prüft, kopiert oder ändert seinen Inhalt nicht.", "The console the runtime shows the game.": "Die Konsole, auf der die Laufzeit das Spiel anzeigt.", "Load the mods installed in this game runtime.": "Die in dieser Laufzeit installierten Mods laden.", "Let the runtime load the mods in its own folders": "Mods aus den Laufzeitordnern laden lassen",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Für Offline-Spiel leer lassen. In sixm.json gespeichert; der Spiel-Host liest Änderungen während des Betriebs.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Ein Buchstabe, eine Ziffer oder Funktionstaste. F8–F10 sind für Spielmenüs reserviert.", "Run the connected server's Lua resources in the game host.": "Lua-Ressourcen des verbundenen Servers im Spiel-Host ausführen.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "Dies sind dieselben settings.ini-Optionen wie in F10. F10-Änderungen gelten sofort; hier gespeicherte Änderungen beim nächsten Start. Vor dem Bearbeiten neu laden, um neuere F10-Änderungen einzuschließen.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Wähle eine Schnittstellenadresse oder gib eine ein. 0.0.0.0 lauscht auf allen LAN- und VPN-IPv4-Schnittstellen.", "Game and server discovery port. Save while the server is stopped.": "Spiel- und Server-Suchport. Speichern, wenn der Server gestoppt ist.", "Shown to players joining your LAN session.": "Wird Spielern angezeigt, die deiner LAN-Sitzung beitreten.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Teile eine angezeigte LAN- oder VPN-Adresse mit Freunden. Erlaube den Server in der Windows-Firewall für LAN-Zugriff.", "The launcher owns this server and stops it when the window closes.": "Der Launcher verwaltet diesen Server und stoppt ihn beim Schließen des Fensters.", "Try": "Beispiele:", "for commands. Anything else is sent to the server you are connected to.": "für Befehle. Alles andere wird an den verbundenen Server gesendet.",
      "No answer": "Keine Antwort", "Measuring": "Wird gemessen", "No favourites yet": "Noch keine Favoriten", "Select a server and press the star to keep it here.": "Wähle einen Server und markiere ihn mit dem Stern, um ihn hier zu speichern.", "You have not joined a server yet": "Du bist noch keinem Server beigetreten", "Servers you join are kept here, most recent first.": "Beigetretene Server stehen hier, zuletzt verwendete zuerst.", "Reading the server list…": "Serverliste wird gelesen…", "Nothing here yet. What a server's scripts print shows up in this window.": "Noch keine Ausgabe. Meldungen der Serverskripte erscheinen hier.", "No runtime is chosen. SixM works without one.": "Keine Laufzeit ausgewählt. SixM funktioniert auch ohne.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "Das ist keine gültige Adresse. Verwende z. B. https://example.com/servers.json oder host:30110.", "Nobody is on right now.": "Derzeit ist niemand online.", "Waiting for the server to answer.": "Warte auf die Antwort des Servers.", "No game is attached yet. ": "Es ist noch kein Spiel verbunden. ", "No editable settings were found in this configuration.": "Keine bearbeitbaren Einstellungen in dieser Konfiguration gefunden.", "Previous page": "Vorherige Seite", "Next page": "Nächste Seite", "Previous settings page": "Vorherige Einstellungsseite", "Next settings page": "Nächste Einstellungsseite", "Game setting pages": "Spiel-Einstellungsseiten",
    },
    fr: {
      "Search name, tag, address or resource": "Rechercher un nom, tag, adresse ou ressource", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Une liste maîtresse est une adresse depuis laquelle le launcher lit des adresses de serveurs. Il interroge ensuite chaque serveur pour obtenir son nom, ses joueurs et son ping.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "Cette page du launcher est ouverte dans un navigateur. Les serveurs sont inaccessibles ici ; ouvrez le launcher SixM.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "Choisissez l’installation zlarp et le dossier du jeu. La sortie du lancement est disponible dans la console.", "Use a local installation with the SixM in-game host for multiplayer.": "Utilisez une installation locale avec l’hôte SixM intégré pour le multijoueur.", "The folder that holds": "Le dossier contenant", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "Laissez vide pour rechercher dans Téléchargements, Bureau, Jeux et votre dossier personnel.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "Votre copie du jeu. SixM transmet ce dossier au runtime sans vérifier, copier ni modifier son contenu.", "The console the runtime shows the game.": "La console sur laquelle le runtime affiche le jeu.", "Load the mods installed in this game runtime.": "Charger les mods installés dans ce runtime.", "Let the runtime load the mods in its own folders": "Laisser le runtime charger les mods de ses dossiers",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Laissez vide pour jouer hors ligne. Enregistré dans sixm.json ; l’hôte du jeu lit les changements à chaud.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Une lettre, un chiffre ou une touche de fonction. F8–F10 sont réservées aux menus du jeu.", "Run the connected server's Lua resources in the game host.": "Exécuter les ressources Lua du serveur connecté dans l’hôte du jeu.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "Ce sont les mêmes options settings.ini que celles de F10. Les changements F10 sont immédiats ; ceux enregistrés ici s’appliquent au prochain lancement. Rechargez avant de modifier pour inclure les changements F10 récents.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Choisissez une adresse d’interface ou saisissez-en une. 0.0.0.0 écoute sur toutes les interfaces IPv4 LAN et VPN.", "Game and server discovery port. Save while the server is stopped.": "Port du jeu et de découverte du serveur. Enregistrez lorsque le serveur est arrêté.", "Shown to players joining your LAN session.": "Affiché aux joueurs qui rejoignent votre session LAN.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Partagez une adresse LAN ou VPN avec vos amis. Autorisez le serveur dans le pare-feu Windows pour l’accès LAN.", "The launcher owns this server and stops it when the window closes.": "Le launcher gère ce serveur et l’arrête à la fermeture de la fenêtre.", "Try": "Essayez", "for commands. Anything else is sent to the server you are connected to.": "pour les commandes. Tout autre texte est envoyé au serveur connecté.",
      "No answer": "Aucune réponse", "Measuring": "Mesure en cours", "No favourites yet": "Aucun favori", "Select a server and press the star to keep it here.": "Sélectionnez un serveur et cliquez sur l’étoile pour le garder ici.", "You have not joined a server yet": "Vous n’avez encore rejoint aucun serveur", "Servers you join are kept here, most recent first.": "Les serveurs rejoints sont conservés ici, du plus récent au plus ancien.", "Reading the server list…": "Lecture de la liste des serveurs…", "Nothing here yet. What a server's scripts print shows up in this window.": "Rien pour le moment. Les sorties des scripts du serveur apparaîtront ici.", "No runtime is chosen. SixM works without one.": "Aucun runtime sélectionné. SixM fonctionne sans runtime.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "Adresse invalide. Utilisez par exemple https://example.com/servers.json ou host:30110.", "Nobody is on right now.": "Personne n’est connecté pour le moment.", "Waiting for the server to answer.": "En attente de la réponse du serveur.", "No game is attached yet. ": "Aucun jeu n’est encore associé. ", "No editable settings were found in this configuration.": "Aucun paramètre modifiable dans cette configuration.", "Previous page": "Page précédente", "Next page": "Page suivante", "Previous settings page": "Page de paramètres précédente", "Next settings page": "Page de paramètres suivante", "Game setting pages": "Pages des paramètres du jeu",
    },
    it: {
      "Search name, tag, address or resource": "Cerca nome, tag, indirizzo o risorsa", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Una master list è un indirizzo da cui il launcher legge gli indirizzi dei server. Poi interroga ogni server per nome, giocatori e ping.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "Questa pagina del launcher è aperta in un browser. Qui non può raggiungere i server; apri il launcher SixM.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "Scegli l’installazione zlarp e la cartella del gioco. L’output di avvio è nella Console.", "Use a local installation with the SixM in-game host for multiplayer.": "Per il multiplayer usa un’installazione locale con l’host SixM nel gioco.", "The folder that holds": "La cartella che contiene", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "Lascia vuoto per cercare in Download, Desktop, Giochi e nella cartella utente.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "La tua copia del gioco. SixM passa questa cartella al runtime senza controllarne, copiarne o modificarne il contenuto.", "The console the runtime shows the game.": "La console su cui il runtime mostra il gioco.", "Load the mods installed in this game runtime.": "Carica le mod installate in questo runtime.", "Let the runtime load the mods in its own folders": "Consenti al runtime di caricare le mod nelle sue cartelle",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Lascia vuoto per giocare offline. Salvato in sixm.json; l’host del gioco legge le modifiche mentre è in esecuzione.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Una lettera, un numero o un tasto funzione. F8–F10 sono riservati ai menu di gioco.", "Run the connected server's Lua resources in the game host.": "Esegui le risorse Lua del server connesso nell’host del gioco.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "Sono le stesse opzioni settings.ini usate da F10. Le modifiche da F10 sono immediate; quelle salvate qui valgono al prossimo avvio. Ricarica prima di modificare per includere gli aggiornamenti F10.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Scegli un indirizzo di rete o inseriscilo. 0.0.0.0 ascolta su tutte le interfacce IPv4 LAN e VPN.", "Game and server discovery port. Save while the server is stopped.": "Porta del gioco e della ricerca server. Salva quando il server è fermo.", "Shown to players joining your LAN session.": "Mostrato ai giocatori che entrano nella sessione LAN.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Condividi un indirizzo LAN o VPN con gli amici. Consenti l’accesso LAN al server nel Firewall di Windows.", "The launcher owns this server and stops it when the window closes.": "Il launcher gestisce il server e lo arresta quando chiudi la finestra.", "Try": "Prova", "for commands. Anything else is sent to the server you are connected to.": "per i comandi. Il resto viene inviato al server connesso.",
      "No answer": "Nessuna risposta", "Measuring": "Misurazione", "No favourites yet": "Nessun preferito", "Select a server and press the star to keep it here.": "Seleziona un server e premi la stella per salvarlo qui.", "You have not joined a server yet": "Non hai ancora visitato server", "Servers you join are kept here, most recent first.": "I server visitati sono qui, dal più recente.", "Reading the server list…": "Lettura elenco server…", "Nothing here yet. What a server's scripts print shows up in this window.": "Ancora niente. L’output degli script del server apparirà qui.", "No runtime is chosen. SixM works without one.": "Nessun runtime selezionato. SixM funziona anche senza.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "Indirizzo non valido. Usa ad esempio https://example.com/servers.json o host:30110.", "Nobody is on right now.": "Nessuno è online.", "Waiting for the server to answer.": "In attesa della risposta del server.", "No game is attached yet. ": "Nessun gioco collegato. ", "No editable settings were found in this configuration.": "Nessuna impostazione modificabile trovata.", "Previous page": "Pagina precedente", "Next page": "Pagina successiva", "Previous settings page": "Pagina impostazioni precedente", "Next settings page": "Pagina impostazioni successiva", "Game setting pages": "Pagine impostazioni gioco",
    },
    ru: {
      "Search name, tag, address or resource": "Поиск по имени, тегу, адресу или ресурсу", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Мастер-список — адрес, откуда лаунчер получает адреса серверов. Затем он запрашивает у каждого сервера имя, игроков и задержку.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "Это страница лаунчера в браузере. Здесь серверы недоступны; откройте сам лаунчер SixM.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "Выберите установку zlarp и папку игры. Вывод запуска доступен в консоли.", "Use a local installation with the SixM in-game host for multiplayer.": "Для сетевой игры используйте локальную установку с внутриигровым хостом SixM.", "The folder that holds": "Папка, содержащая", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "Оставьте пустым для поиска в Загрузках, на Рабочем столе, в Играх и домашней папке.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "Ваша копия игры. SixM передаёт эту папку среде запуска и не проверяет, не копирует и не меняет её содержимое.", "The console the runtime shows the game.": "Консоль, на которой среда запуска показывает игру.", "Load the mods installed in this game runtime.": "Загрузить моды, установленные в этой среде.", "Let the runtime load the mods in its own folders": "Разрешить загрузку модов из папок среды запуска",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Оставьте пустым для автономной игры. Сохранено в sixm.json; игровой хост считывает изменения во время работы.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Буква, цифра или функциональная клавиша. F8–F10 зарезервированы меню игры.", "Run the connected server's Lua resources in the game host.": "Запускать Lua-ресурсы подключённого сервера в игровом хосте.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "Это те же параметры settings.ini, что и в F10. Изменения F10 применяются сразу, сохранённые здесь — при следующем запуске. Перед редактированием обновите список, чтобы учесть новые изменения F10.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Выберите или введите адрес интерфейса. 0.0.0.0 принимает подключения на всех интерфейсах IPv4 LAN и VPN.", "Game and server discovery port. Save while the server is stopped.": "Порт игры и обнаружения сервера. Сохраняйте при остановленном сервере.", "Shown to players joining your LAN session.": "Показывается игрокам, подключающимся к вашей LAN-сессии.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Отправьте друзьям адрес LAN или VPN. Разрешите серверу доступ через брандмауэр Windows.", "The launcher owns this server and stops it when the window closes.": "Лаунчер управляет сервером и останавливает его при закрытии окна.", "Try": "Команды:", "for commands. Anything else is sent to the server you are connected to.": "для команд. Остальной ввод отправляется подключённому серверу.",
      "No answer": "Нет ответа", "Measuring": "Измерение", "No favourites yet": "Пока нет избранного", "Select a server and press the star to keep it here.": "Выберите сервер и нажмите звёздочку, чтобы сохранить его здесь.", "You have not joined a server yet": "Вы ещё не подключались к серверу", "Servers you join are kept here, most recent first.": "Недавно посещённые серверы отображаются здесь.", "Reading the server list…": "Загрузка списка серверов…", "Nothing here yet. What a server's scripts print shows up in this window.": "Пока пусто. Вывод скриптов сервера появится в этом окне.", "No runtime is chosen. SixM works without one.": "Среда запуска не выбрана. SixM работает и без неё.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "Неверный адрес. Используйте https://example.com/servers.json или host:30110.", "Nobody is on right now.": "Сейчас игроков нет.", "Waiting for the server to answer.": "Ожидание ответа сервера.", "No game is attached yet. ": "Игра ещё не подключена. ", "No editable settings were found in this configuration.": "В этой конфигурации нет редактируемых параметров.", "Previous page": "Предыдущая страница", "Next page": "Следующая страница", "Previous settings page": "Предыдущая страница настроек", "Next settings page": "Следующая страница настроек", "Game setting pages": "Страницы настроек игры",
    },
    es: {
      "Search name, tag, address or resource": "Buscar por nombre, etiqueta, dirección o recurso", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Una lista maestra es una dirección desde la que el launcher obtiene direcciones de servidores. Después consulta a cada servidor su nombre, jugadores y ping.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "Esta página del launcher está abierta en un navegador. Aquí no puede acceder a servidores; abre el launcher SixM.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "Elige tu instalación de zlarp y la carpeta del juego. La salida de inicio está en la consola.", "Use a local installation with the SixM in-game host for multiplayer.": "Usa una instalación local con el host de SixM dentro del juego para jugar en línea.", "The folder that holds": "La carpeta que contiene", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "Déjalo vacío para buscar en Descargas, Escritorio, Juegos y tu carpeta personal.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "Tu copia del juego. SixM solo pasa esta carpeta al runtime; no revisa, copia ni modifica su contenido.", "The console the runtime shows the game.": "La consola en la que el runtime muestra el juego.", "Load the mods installed in this game runtime.": "Cargar los mods instalados en este runtime.", "Let the runtime load the mods in its own folders": "Permitir que el runtime cargue los mods de sus carpetas",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Déjalo vacío para jugar sin conexión. Se guarda en sixm.json; el host lee los cambios mientras se ejecuta.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Una letra, número o tecla de función. F8–F10 están reservadas para los menús del juego.", "Run the connected server's Lua resources in the game host.": "Ejecutar los recursos Lua del servidor conectado en el host del juego.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "Son las mismas opciones settings.ini que usa F10. Los cambios de F10 se aplican al instante; los guardados aquí, al próximo inicio. Recarga antes de editar para incluir los cambios recientes de F10.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Elige una dirección de interfaz o escríbela. 0.0.0.0 escucha en todas las interfaces IPv4 de LAN y VPN.", "Game and server discovery port. Save while the server is stopped.": "Puerto del juego y de descubrimiento. Guarda cuando el servidor esté detenido.", "Shown to players joining your LAN session.": "Se muestra a quienes se unan a tu sesión LAN.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Comparte una dirección LAN o VPN con tus amigos. Permite el servidor en el Firewall de Windows.", "The launcher owns this server and stops it when the window closes.": "El launcher administra este servidor y lo detiene al cerrar la ventana.", "Try": "Prueba", "for commands. Anything else is sent to the server you are connected to.": "para ver comandos. Lo demás se envía al servidor conectado.",
      "No answer": "Sin respuesta", "Measuring": "Midiendo", "No favourites yet": "Aún no hay favoritos", "Select a server and press the star to keep it here.": "Selecciona un servidor y pulsa la estrella para guardarlo aquí.", "You have not joined a server yet": "Aún no te has unido a ningún servidor", "Servers you join are kept here, most recent first.": "Los servidores a los que te unes aparecen aquí, empezando por el más reciente.", "Reading the server list…": "Leyendo la lista de servidores…", "Nothing here yet. What a server's scripts print shows up in this window.": "Todavía no hay nada. La salida de los scripts del servidor aparecerá aquí.", "No runtime is chosen. SixM works without one.": "No se ha elegido un runtime. SixM funciona sin uno.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "La dirección no es válida. Usa https://example.com/servers.json o host:30110.", "Nobody is on right now.": "No hay nadie conectado ahora.", "Waiting for the server to answer.": "Esperando respuesta del servidor.", "No game is attached yet. ": "Aún no hay ningún juego conectado. ", "No editable settings were found in this configuration.": "No se encontraron ajustes editables.", "Previous page": "Página anterior", "Next page": "Página siguiente", "Previous settings page": "Página de ajustes anterior", "Next settings page": "Página de ajustes siguiente", "Game setting pages": "Páginas de ajustes del juego",
    },
    pl: {
      "Search name, tag, address or resource": "Szukaj nazwy, tagu, adresu lub zasobu", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Lista główna to adres, z którego launcher pobiera adresy serwerów. Następnie pyta każdy serwer o nazwę, graczy i ping.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "To strona launchera otwarta w przeglądarce. Nie ma tu dostępu do serwerów; otwórz launcher SixM.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "Wybierz instalację zlarp i folder gry. Wynik uruchomienia jest dostępny w Konsoli.", "Use a local installation with the SixM in-game host for multiplayer.": "Do gry wieloosobowej użyj lokalnej instalacji z hostem SixM w grze.", "The folder that holds": "Folder zawierający", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "Pozostaw puste, aby szukać w Pobranych, na Pulpicie, w Grach i folderze domowym.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "Twoja kopia gry. SixM przekazuje folder do runtime i nie sprawdza, nie kopiuje ani nie zmienia jego zawartości.", "The console the runtime shows the game.": "Konsola, na której runtime wyświetla grę.", "Load the mods installed in this game runtime.": "Załaduj mody zainstalowane w tym runtime.", "Let the runtime load the mods in its own folders": "Pozwól runtime ładować mody z własnych folderów",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Pozostaw puste dla gry offline. Zapisano w sixm.json; host odczytuje zmiany podczas działania.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Litera, cyfra lub klawisz funkcyjny. F8–F10 są zarezerwowane dla menu gry.", "Run the connected server's Lua resources in the game host.": "Uruchom zasoby Lua połączonego serwera w hoście gry.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "To te same opcje settings.ini co w F10. Zmiany F10 działają od razu; zapisane tutaj obowiązują od następnego uruchomienia. Wczytaj ponownie przed edycją, aby uwzględnić nowsze zmiany F10.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Wybierz lub wpisz adres interfejsu. 0.0.0.0 nasłuchuje na wszystkich interfejsach IPv4 LAN i VPN.", "Game and server discovery port. Save while the server is stopped.": "Port gry i wykrywania serwera. Zapisz, gdy serwer jest zatrzymany.", "Shown to players joining your LAN session.": "Widoczna dla graczy dołączających do sesji LAN.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Udostępnij znajomym adres LAN lub VPN. Zezwól serwerowi na dostęp w Zaporze systemu Windows.", "The launcher owns this server and stops it when the window closes.": "Launcher zarządza serwerem i zatrzymuje go po zamknięciu okna.", "Try": "Przykłady:", "for commands. Anything else is sent to the server you are connected to.": "dla poleceń. Pozostały tekst trafia do połączonego serwera.",
      "No answer": "Brak odpowiedzi", "Measuring": "Pomiar", "No favourites yet": "Brak ulubionych", "Select a server and press the star to keep it here.": "Wybierz serwer i kliknij gwiazdkę, aby zapisać go tutaj.", "You have not joined a server yet": "Nie dołączono jeszcze do serwera", "Servers you join are kept here, most recent first.": "Ostatnio odwiedzane serwery są tutaj.", "Reading the server list…": "Wczytywanie listy serwerów…", "Nothing here yet. What a server's scripts print shows up in this window.": "Na razie pusto. Wynik skryptów serwera pojawi się w tym oknie.", "No runtime is chosen. SixM works without one.": "Nie wybrano runtime. SixM działa również bez niego.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "Nieprawidłowy adres. Użyj np. https://example.com/servers.json lub host:30110.", "Nobody is on right now.": "Nikogo teraz nie ma.", "Waiting for the server to answer.": "Oczekiwanie na odpowiedź serwera.", "No game is attached yet. ": "Gra nie jest jeszcze podłączona. ", "No editable settings were found in this configuration.": "Nie znaleziono ustawień do edycji.", "Previous page": "Poprzednia strona", "Next page": "Następna strona", "Previous settings page": "Poprzednia strona ustawień", "Next settings page": "Następna strona ustawień", "Game setting pages": "Strony ustawień gry",
    },
    "pt-BR": {
      "Search name, tag, address or resource": "Buscar nome, tag, endereço ou recurso", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Uma lista mestra é um endereço de onde o launcher obtém endereços de servidores. Depois, consulta cada servidor sobre nome, jogadores e ping.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "Esta página do launcher está aberta no navegador. Não é possível acessar servidores daqui; abra o launcher SixM.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "Escolha a instalação do zlarp e a pasta do jogo. A saída da inicialização fica no Console.", "Use a local installation with the SixM in-game host for multiplayer.": "Use uma instalação local com o host do SixM no jogo para jogar em rede.", "The folder that holds": "A pasta que contém", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "Deixe vazio para procurar em Downloads, Área de Trabalho, Jogos e na pasta pessoal.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "Sua cópia do jogo. O SixM apenas informa esta pasta ao runtime; não verifica, copia nem altera seu conteúdo.", "The console the runtime shows the game.": "O console em que o runtime exibe o jogo.", "Load the mods installed in this game runtime.": "Carregar os mods instalados neste runtime.", "Let the runtime load the mods in its own folders": "Permitir que o runtime carregue os mods das próprias pastas",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Deixe vazio para jogar offline. Salvo em sixm.json; o host lê alterações enquanto está em execução.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Uma letra, número ou tecla de função. F8–F10 são reservadas aos menus do jogo.", "Run the connected server's Lua resources in the game host.": "Executar os recursos Lua do servidor conectado no host do jogo.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "São as mesmas opções settings.ini do F10. Alterações do F10 são imediatas; as salvas aqui valem na próxima inicialização. Recarregue antes de editar para incluir mudanças recentes do F10.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Escolha ou digite um endereço de interface. 0.0.0.0 escuta em todas as interfaces IPv4 da LAN e VPN.", "Game and server discovery port. Save while the server is stopped.": "Porta do jogo e descoberta do servidor. Salve com o servidor parado.", "Shown to players joining your LAN session.": "Exibido para quem entrar na sua sessão LAN.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Compartilhe um endereço LAN ou VPN com amigos. Autorize o servidor no Firewall do Windows.", "The launcher owns this server and stops it when the window closes.": "O launcher gerencia este servidor e o encerra quando a janela é fechada.", "Try": "Use", "for commands. Anything else is sent to the server you are connected to.": "para ver os comandos. O restante é enviado ao servidor conectado.",
      "No answer": "Sem resposta", "Measuring": "Medindo", "No favourites yet": "Ainda sem favoritos", "Select a server and press the star to keep it here.": "Selecione um servidor e pressione a estrela para mantê-lo aqui.", "You have not joined a server yet": "Você ainda não entrou em um servidor", "Servers you join are kept here, most recent first.": "Os servidores acessados ficam aqui, começando pelo mais recente.", "Reading the server list…": "Lendo a lista de servidores…", "Nothing here yet. What a server's scripts print shows up in this window.": "Ainda não há nada. A saída dos scripts do servidor aparecerá nesta janela.", "No runtime is chosen. SixM works without one.": "Nenhum runtime escolhido. O SixM funciona sem um.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "Esse endereço não é válido. Use https://example.com/servers.json ou host:30110.", "Nobody is on right now.": "Ninguém está conectado agora.", "Waiting for the server to answer.": "Aguardando resposta do servidor.", "No game is attached yet. ": "Nenhum jogo está conectado ainda. ", "No editable settings were found in this configuration.": "Nenhuma configuração editável foi encontrada.", "Previous page": "Página anterior", "Next page": "Próxima página", "Previous settings page": "Página de configurações anterior", "Next settings page": "Próxima página de configurações", "Game setting pages": "Páginas de configuração do jogo",
    },
    tr: {
      "Search name, tag, address or resource": "Ad, etiket, adres veya kaynak ara", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "Ana liste, başlatıcının sunucu adreslerini okuduğu adrestir. Ardından her sunucuya adı, oyuncuları ve pingi sorulur.", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "Bu, başlatıcının tarayıcıda açılmış sayfasıdır. Sunuculara buradan erişilemez; SixM başlatıcısını açın.",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "zlarp kurulumunu ve oyun klasörünü seçin. Başlatma çıktısı Konsol'da görünür.", "Use a local installation with the SixM in-game host for multiplayer.": "Çok oyunculu için SixM oyun içi ana bilgisayarını içeren yerel kurulumu kullanın.", "The folder that holds": "Şunu içeren klasör:", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "İndirilenler, Masaüstü, Oyunlar ve kullanıcı klasöründe aramak için boş bırakın.", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "Oyunun size ait kopyası. SixM bu klasörü yalnızca çalışma zamanına iletir; içeriğini denetlemez, kopyalamaz veya değiştirmez.", "The console the runtime shows the game.": "Çalışma zamanının oyunu gösterdiği konsol.", "Load the mods installed in this game runtime.": "Bu çalışma zamanına yüklenen modları yükle.", "Let the runtime load the mods in its own folders": "Çalışma zamanının kendi klasörlerindeki modları yüklemesine izin ver",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "Çevrimdışı oynamak için boş bırakın. sixm.json'a kaydedilir; oyun ana bilgisayarı değişiklikleri çalışırken okur.", "A letter, digit or function key. F8–F10 are reserved by game menus.": "Bir harf, rakam veya işlev tuşu. F8–F10 oyun menülerine ayrılmıştır.", "Run the connected server's Lua resources in the game host.": "Bağlı sunucunun Lua kaynaklarını oyun ana bilgisayarında çalıştır.", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "Bunlar F10'un kullandığı settings.ini seçenekleridir. F10 değişiklikleri hemen uygulanır; buradakiler sonraki açılışta geçerlidir. Düzenlemeden önce yeniden yükleyerek yeni F10 değişikliklerini alın.",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "Bir arayüz adresi seçin veya yazın. 0.0.0.0 tüm LAN ve VPN IPv4 arayüzlerini dinler.", "Game and server discovery port. Save while the server is stopped.": "Oyun ve sunucu bulma bağlantı noktası. Sunucu dururken kaydedin.", "Shown to players joining your LAN session.": "LAN oturumunuza katılan oyunculara gösterilir.", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "Listelenen LAN veya VPN adresini arkadaşlarınızla paylaşın. LAN erişimi için sunucuya Windows Güvenlik Duvarı'nda izin verin.", "The launcher owns this server and stops it when the window closes.": "Sunucuyu başlatıcı yönetir ve pencere kapanınca durdurur.", "Try": "Örnekler:", "for commands. Anything else is sent to the server you are connected to.": "komutlar için. Diğer her şey bağlı olduğunuz sunucuya gönderilir.",
      "No answer": "Yanıt yok", "Measuring": "Ölçülüyor", "No favourites yet": "Henüz favori yok", "Select a server and press the star to keep it here.": "Burada tutmak için bir sunucu seçip yıldıza basın.", "You have not joined a server yet": "Henüz bir sunucuya katılmadınız", "Servers you join are kept here, most recent first.": "Katıldığınız sunucular en yeniden eskiye burada tutulur.", "Reading the server list…": "Sunucu listesi okunuyor…", "Nothing here yet. What a server's scripts print shows up in this window.": "Henüz bir şey yok. Sunucu betiklerinin çıktısı burada görünür.", "No runtime is chosen. SixM works without one.": "Çalışma zamanı seçilmedi. SixM onsuz da çalışır.", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "Bu bir adres değil. https://example.com/servers.json veya host:30110 gibi bir değer kullanın.", "Nobody is on right now.": "Şu anda kimse yok.", "Waiting for the server to answer.": "Sunucunun yanıtı bekleniyor.", "No game is attached yet. ": "Henüz bir oyun bağlanmadı. ", "No editable settings were found in this configuration.": "Bu yapılandırmada düzenlenebilir ayar bulunamadı.", "Previous page": "Önceki sayfa", "Next page": "Sonraki sayfa", "Previous settings page": "Önceki ayar sayfası", "Next settings page": "Sonraki ayar sayfası", "Game setting pages": "Oyun ayarı sayfaları",
    },
    "zh-CN": {
      "Search name, tag, address or resource": "搜索名称、标签、地址或资源", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "主列表是启动器读取服务器地址的来源。随后启动器会直接查询各服务器的名称、玩家数和延迟。", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "这是在浏览器中打开的启动器页面，无法在此连接服务器；请打开 SixM 启动器。",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "选择 zlarp 安装目录和游戏目录。启动输出可在控制台查看。", "Use a local installation with the SixM in-game host for multiplayer.": "联机需要使用带有 SixM 游戏内主机的本地安装。", "The folder that holds": "包含以下文件的目录：", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "留空则在下载、桌面、游戏和用户目录中查找。", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "你自己的游戏副本。SixM 只会将此目录传给运行时，不会检查、复制或修改其中内容。", "The console the runtime shows the game.": "运行时用于显示游戏的主机型号。", "Load the mods installed in this game runtime.": "加载此游戏运行时中安装的模组。", "Let the runtime load the mods in its own folders": "允许运行时加载自身目录中的模组",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "留空表示离线游玩。设置保存至 sixm.json；游戏主机运行时会读取配置变更。", "A letter, digit or function key. F8–F10 are reserved by game menus.": "字母、数字或功能键。F8–F10 为游戏菜单保留。", "Run the connected server's Lua resources in the game host.": "在游戏主机中运行已连接服务器的 Lua 资源。", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "这些选项与 F10 使用的 settings.ini 相同。F10 修改会立即生效；此处保存的修改将在下次启动时生效。编辑前请重新加载，以包含较新的 F10 修改。",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "选择或输入网卡地址。0.0.0.0 会监听所有局域网和 VPN IPv4 网卡。", "Game and server discovery port. Save while the server is stopped.": "游戏与服务器发现端口。请在服务器停止时保存。", "Shown to players joining your LAN session.": "显示给加入局域网会话的玩家。", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "将列出的局域网或 VPN 地址分享给朋友。要允许局域网访问，请在 Windows 防火墙中放行服务器。", "The launcher owns this server and stops it when the window closes.": "此服务器由启动器管理，关闭窗口时会停止。", "Try": "可尝试：", "for commands. Anything else is sent to the server you are connected to.": "查看命令。其他输入会发送至当前连接的服务器。",
      "No answer": "无响应", "Measuring": "正在测量", "No favourites yet": "暂无收藏", "Select a server and press the star to keep it here.": "选择服务器并点击星标，即可将其收藏在这里。", "You have not joined a server yet": "你尚未加入任何服务器", "Servers you join are kept here, most recent first.": "加入过的服务器会按最近加入顺序显示在这里。", "Reading the server list…": "正在读取服务器列表…", "Nothing here yet. What a server's scripts print shows up in this window.": "这里还没有内容。服务器脚本的输出会显示在此窗口。", "No runtime is chosen. SixM works without one.": "尚未选择运行时。SixM 也可以在没有运行时的情况下工作。", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "地址格式无效。请使用 https://example.com/servers.json 或 host:30110 这样的地址。", "Nobody is on right now.": "当前没有玩家。", "Waiting for the server to answer.": "正在等待服务器响应。", "No game is attached yet. ": "尚未连接游戏。", "No editable settings were found in this configuration.": "此配置中没有可编辑的设置。", "Previous page": "上一页", "Next page": "下一页", "Previous settings page": "上一设置页", "Next settings page": "下一设置页", "Game setting pages": "游戏设置分页",
    },
    "zh-TW": {
      "Search name, tag, address or resource": "搜尋名稱、標籤、位址或資源", "A master list is an address the launcher reads server addresses from. Each server on it is then asked directly for its name, players and ping.": "主清單是啟動器讀取伺服器位址的來源。接著啟動器會直接查詢各伺服器的名稱、玩家數與延遲。", "This is the launcher's page opened in a browser. It cannot reach servers from here; open the SixM launcher itself.": "這是以瀏覽器開啟的啟動器頁面，無法在此連線伺服器；請開啟 SixM 啟動器。",
      "Choose your zlarp installation and game folder. Launch output is available in the Console.": "選擇 zlarp 安裝目錄與遊戲目錄。啟動輸出可在主控台查看。", "Use a local installation with the SixM in-game host for multiplayer.": "多人連線需使用含有 SixM 遊戲內主機的本機安裝。", "The folder that holds": "包含以下檔案的資料夾：", "Leave empty to look in Downloads, Desktop, Games and your home folder.": "留白則會在下載、桌面、遊戲與使用者資料夾中搜尋。", "Your own copy of the game. SixM only passes this folder to the runtime; it does not check, copy or change what is in it.": "你自己的遊戲副本。SixM 只會將此資料夾傳給執行階段，不會檢查、複製或變更其中內容。", "The console the runtime shows the game.": "執行階段用來顯示遊戲的主機型號。", "Load the mods installed in this game runtime.": "載入此遊戲執行階段中安裝的模組。", "Let the runtime load the mods in its own folders": "允許執行階段載入其資料夾中的模組",
      "Leave empty for offline play. Saved to sixm.json; the game host reads changes while running.": "留白代表離線遊玩。設定儲存至 sixm.json；遊戲主機執行時會讀取變更。", "A letter, digit or function key. F8–F10 are reserved by game menus.": "英文字母、數字或功能鍵。F8–F10 保留給遊戲選單使用。", "Run the connected server's Lua resources in the game host.": "在遊戲主機中執行已連線伺服器的 Lua 資源。", "These are the same settings.ini options used by F10. F10 changes apply immediately; changes saved here apply on the next launch. Reload before editing to include newer F10 changes.": "這些選項與 F10 使用的 settings.ini 相同。F10 變更會立即生效；在此儲存的變更會於下次啟動套用。編輯前請重新載入，以納入較新的 F10 變更。",
      "Choose an interface address or type one. 0.0.0.0 listens on all LAN and VPN IPv4 interfaces.": "選擇或輸入網路介面位址。0.0.0.0 會監聽所有區域網路與 VPN IPv4 介面。", "Game and server discovery port. Save while the server is stopped.": "遊戲與伺服器探索連接埠。請在伺服器停止時儲存。", "Shown to players joining your LAN session.": "顯示給加入區域網路工作階段的玩家。", "Share a listed LAN or VPN address with friends. Permit the server through Windows Firewall for LAN access.": "將列出的區域網路或 VPN 位址分享給朋友。若要允許區域網路存取，請在 Windows 防火牆放行伺服器。", "The launcher owns this server and stops it when the window closes.": "此伺服器由啟動器管理，關閉視窗時會停止。", "Try": "可試試：", "for commands. Anything else is sent to the server you are connected to.": "查看指令。其他輸入會傳送至目前連線的伺服器。",
      "No answer": "沒有回應", "Measuring": "測量中", "No favourites yet": "尚無收藏", "Select a server and press the star to keep it here.": "選擇伺服器並按下星號，即可將它收藏在這裡。", "You have not joined a server yet": "你尚未加入任何伺服器", "Servers you join are kept here, most recent first.": "加入過的伺服器會依最近加入順序顯示在這裡。", "Reading the server list…": "正在讀取伺服器清單…", "Nothing here yet. What a server's scripts print shows up in this window.": "目前沒有內容。伺服器指令碼的輸出會顯示在此視窗。", "No runtime is chosen. SixM works without one.": "尚未選擇執行階段。SixM 不使用執行階段也能運作。", "That is not an address. Use something like https://example.com/servers.json or host:30110.": "位址格式無效。請使用 https://example.com/servers.json 或 host:30110 之類的位址。", "Nobody is on right now.": "目前沒有玩家。", "Waiting for the server to answer.": "正在等待伺服器回應。", "No game is attached yet. ": "尚未連接遊戲。", "No editable settings were found in this configuration.": "此設定中沒有可編輯的項目。", "Previous page": "上一頁", "Next page": "下一頁", "Previous settings page": "上一個設定頁面", "Next settings page": "下一個設定頁面", "Game setting pages": "遊戲設定分頁",
    },
  };
  const codes = Object.fromEntries(languages.map(([code], index) => [code, Object.fromEntries(source.map((text, i) => [text, index === 0 ? text : translated[code]?.[i] ?? text]))]));
  const supported = new Map(languages.map(([code]) => [code.toLowerCase(), code]));
  const live = {
    de: {
      "no answer": "keine Antwort", "different version": "andere Version", "unknown": "unbekannt",
      "Try fewer words, or turn off a filter.": "Verwende weniger Wörter oder deaktiviere einen Filter.", "Clear search and filters": "Suche und Filter löschen",
      "You are connected. ": "Du bist verbunden. ", "Stop connecting": "Verbindungsversuch abbrechen", "Connect directly": "Direkt verbinden",
      "Use the console": "Konsole verwenden", "Add a master list": "Masterliste hinzufügen", "Reading the server list…": "Serverliste wird gelesen…",
      "Connected to ": "Verbunden mit ", "Connecting to ": "Verbindung zu ", "measuring": "wird gemessen",
      "No servers joined yet.": "Noch keinem Server beigetreten.", "Check the highlighted value range": "Markierten Wertebereich prüfen",
      "Unsaved changes": "Ungespeicherte Änderungen", "Loaded": "Geladen", "Saved (used next launch).": "Gespeichert (wird beim nächsten Start verwendet).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "Gib eine Adresse wie 127.0.0.1:30120 oder play.example.com ein.",
      "Start the server to see LAN/VPN addresses.": "Starte den Server, um LAN-/VPN-Adressen anzuzeigen.", "Start the server to see the local status address.": "Starte den Server, um die lokale Statusadresse anzuzeigen."
    },
    fr: {
      "no answer": "sans réponse", "different version": "version différente", "unknown": "inconnu",
      "Try fewer words, or turn off a filter.": "Essayez moins de mots ou désactivez un filtre.", "Clear search and filters": "Effacer la recherche et les filtres",
      "You are connected. ": "Vous êtes connecté. ", "Stop connecting": "Arrêter la connexion", "Connect directly": "Connexion directe",
      "Use the console": "Utiliser la console", "Add a master list": "Ajouter une liste principale", "Reading the server list…": "Lecture de la liste des serveurs…",
      "Connected to ": "Connecté à ", "Connecting to ": "Connexion à ", "measuring": "mesure en cours",
      "No servers joined yet.": "Vous n’avez encore rejoint aucun serveur.", "Check the highlighted value range": "Vérifiez la plage de valeurs surlignée",
      "Unsaved changes": "Modifications non enregistrées", "Loaded": "Chargé", "Saved (used next launch).": "Enregistré (appliqué au prochain lancement).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "Saisissez une adresse telle que 127.0.0.1:30120 ou play.example.com.",
      "Start the server to see LAN/VPN addresses.": "Démarrez le serveur pour afficher les adresses LAN/VPN.", "Start the server to see the local status address.": "Démarrez le serveur pour afficher l’adresse d’état locale."
    },
    it: {
      "no answer": "nessuna risposta", "different version": "versione diversa", "unknown": "sconosciuto",
      "Try fewer words, or turn off a filter.": "Prova con meno parole o disattiva un filtro.", "Clear search and filters": "Cancella ricerca e filtri",
      "You are connected. ": "Sei connesso. ", "Stop connecting": "Interrompi connessione", "Connect directly": "Connetti direttamente",
      "Use the console": "Usa la console", "Add a master list": "Aggiungi un elenco master", "Reading the server list…": "Lettura dell’elenco server…",
      "Connected to ": "Connesso a ", "Connecting to ": "Connessione a ", "measuring": "misurazione",
      "No servers joined yet.": "Non hai ancora visitato server.", "Check the highlighted value range": "Controlla l’intervallo evidenziato",
      "Unsaved changes": "Modifiche non salvate", "Loaded": "Caricato", "Saved (used next launch).": "Salvato (attivo al prossimo avvio).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "Inserisci un indirizzo come 127.0.0.1:30120 o play.example.com.",
      "Start the server to see LAN/VPN addresses.": "Avvia il server per vedere gli indirizzi LAN/VPN.", "Start the server to see the local status address.": "Avvia il server per vedere l’indirizzo di stato locale."
    },
    ru: {
      "no answer": "нет ответа", "different version": "другая версия", "unknown": "неизвестно",
      "Try fewer words, or turn off a filter.": "Введите меньше слов или отключите фильтр.", "Clear search and filters": "Очистить поиск и фильтры",
      "You are connected. ": "Вы подключены. ", "Stop connecting": "Отменить подключение", "Connect directly": "Подключиться напрямую",
      "Use the console": "Использовать консоль", "Add a master list": "Добавить мастер-список", "Reading the server list…": "Загрузка списка серверов…",
      "Connected to ": "Подключено к ", "Connecting to ": "Подключение к ", "measuring": "измерение",
      "No servers joined yet.": "Вы ещё не подключались к серверам.", "Check the highlighted value range": "Проверьте выделенный диапазон значений",
      "Unsaved changes": "Есть несохранённые изменения", "Loaded": "Загружено", "Saved (used next launch).": "Сохранено (применится при следующем запуске).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "Введите адрес, например 127.0.0.1:30120 или play.example.com.",
      "Start the server to see LAN/VPN addresses.": "Запустите сервер, чтобы увидеть адреса LAN/VPN.", "Start the server to see the local status address.": "Запустите сервер, чтобы увидеть локальный адрес состояния."
    },
    es: {
      "no answer": "sin respuesta", "different version": "versión diferente", "unknown": "desconocido",
      "Try fewer words, or turn off a filter.": "Prueba con menos palabras o desactiva un filtro.", "Clear search and filters": "Borrar búsqueda y filtros",
      "You are connected. ": "Estás conectado. ", "Stop connecting": "Detener conexión", "Connect directly": "Conectar directamente",
      "Use the console": "Usar la consola", "Add a master list": "Añadir una lista maestra", "Reading the server list…": "Leyendo la lista de servidores…",
      "Connected to ": "Conectado a ", "Connecting to ": "Conectando a ", "measuring": "midiendo",
      "No servers joined yet.": "Aún no te has unido a ningún servidor.", "Check the highlighted value range": "Comprueba el intervalo de valores resaltado",
      "Unsaved changes": "Cambios sin guardar", "Loaded": "Cargado", "Saved (used next launch).": "Guardado (se aplicará al próximo inicio).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "Introduce una dirección como 127.0.0.1:30120 o play.example.com.",
      "Start the server to see LAN/VPN addresses.": "Inicia el servidor para ver las direcciones LAN/VPN.", "Start the server to see the local status address.": "Inicia el servidor para ver la dirección de estado local."
    },
    pl: {
      "no answer": "brak odpowiedzi", "different version": "inna wersja", "unknown": "nieznany",
      "Try fewer words, or turn off a filter.": "Wpisz mniej słów lub wyłącz filtr.", "Clear search and filters": "Wyczyść wyszukiwanie i filtry",
      "You are connected. ": "Połączono. ", "Stop connecting": "Przerwij łączenie", "Connect directly": "Połącz bezpośrednio",
      "Use the console": "Użyj konsoli", "Add a master list": "Dodaj listę główną", "Reading the server list…": "Wczytywanie listy serwerów…",
      "Connected to ": "Połączono z ", "Connecting to ": "Łączenie z ", "measuring": "pomiar",
      "No servers joined yet.": "Nie dołączono jeszcze do żadnego serwera.", "Check the highlighted value range": "Sprawdź podświetlony zakres wartości",
      "Unsaved changes": "Niezapisane zmiany", "Loaded": "Wczytano", "Saved (used next launch).": "Zapisano (zostanie użyte przy następnym uruchomieniu).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "Wpisz adres, np. 127.0.0.1:30120 lub play.example.com.",
      "Start the server to see LAN/VPN addresses.": "Uruchom serwer, aby zobaczyć adresy LAN/VPN.", "Start the server to see the local status address.": "Uruchom serwer, aby zobaczyć lokalny adres statusu."
    },
    "pt-BR": {
      "no answer": "sem resposta", "different version": "versão diferente", "unknown": "desconhecido",
      "Try fewer words, or turn off a filter.": "Tente usar menos palavras ou desativar um filtro.", "Clear search and filters": "Limpar busca e filtros",
      "You are connected. ": "Você está conectado. ", "Stop connecting": "Parar conexão", "Connect directly": "Conectar diretamente",
      "Use the console": "Usar o console", "Add a master list": "Adicionar uma lista mestra", "Reading the server list…": "Lendo a lista de servidores…",
      "Connected to ": "Conectado a ", "Connecting to ": "Conectando a ", "measuring": "medindo",
      "No servers joined yet.": "Você ainda não entrou em nenhum servidor.", "Check the highlighted value range": "Verifique o intervalo de valores destacado",
      "Unsaved changes": "Alterações não salvas", "Loaded": "Carregado", "Saved (used next launch).": "Salvo (usado na próxima inicialização).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "Digite um endereço como 127.0.0.1:30120 ou play.example.com.",
      "Start the server to see LAN/VPN addresses.": "Inicie o servidor para ver os endereços LAN/VPN.", "Start the server to see the local status address.": "Inicie o servidor para ver o endereço de status local."
    },
    tr: {
      "no answer": "yanıt yok", "different version": "farklı sürüm", "unknown": "bilinmiyor",
      "Try fewer words, or turn off a filter.": "Daha az kelime deneyin veya bir filtreyi kapatın.", "Clear search and filters": "Aramayı ve filtreleri temizle",
      "You are connected. ": "Bağlandınız. ", "Stop connecting": "Bağlantıyı durdur", "Connect directly": "Doğrudan bağlan",
      "Use the console": "Konsolu kullan", "Add a master list": "Ana liste ekle", "Reading the server list…": "Sunucu listesi okunuyor…",
      "Connected to ": "Bağlanılan sunucu: ", "Connecting to ": "Bağlanılıyor: ", "measuring": "ölçülüyor",
      "No servers joined yet.": "Henüz hiçbir sunucuya katılmadınız.", "Check the highlighted value range": "Vurgulanan değer aralığını denetleyin",
      "Unsaved changes": "Kaydedilmemiş değişiklikler", "Loaded": "Yüklendi", "Saved (used next launch).": "Kaydedildi (sonraki açılışta kullanılır).",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "127.0.0.1:30120 veya play.example.com gibi bir adres girin.",
      "Start the server to see LAN/VPN addresses.": "LAN/VPN adreslerini görmek için sunucuyu başlatın.", "Start the server to see the local status address.": "Yerel durum adresini görmek için sunucuyu başlatın."
    },
    "zh-CN": {
      "no answer": "无响应", "different version": "版本不一致", "unknown": "未知",
      "Try fewer words, or turn off a filter.": "请减少关键词，或关闭一个筛选条件。", "Clear search and filters": "清除搜索和筛选条件",
      "You are connected. ": "已连接。", "Stop connecting": "停止连接", "Connect directly": "直接连接",
      "Use the console": "使用控制台", "Add a master list": "添加主列表", "Reading the server list…": "正在读取服务器列表…",
      "Connected to ": "已连接到 ", "Connecting to ": "正在连接到 ", "measuring": "正在测量",
      "No servers joined yet.": "尚未加入任何服务器。", "Check the highlighted value range": "请检查高亮显示的取值范围",
      "Unsaved changes": "有未保存的更改", "Loaded": "已加载", "Saved (used next launch).": "已保存（下次启动时生效）。",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "请输入地址，例如 127.0.0.1:30120 或 play.example.com。",
      "Start the server to see LAN/VPN addresses.": "启动服务器后可查看局域网/VPN 地址。", "Start the server to see the local status address.": "启动服务器后可查看本地状态地址。"
    },
    "zh-TW": {
      "no answer": "沒有回應", "different version": "版本不同", "unknown": "未知",
      "Try fewer words, or turn off a filter.": "請減少關鍵字，或關閉一個篩選條件。", "Clear search and filters": "清除搜尋與篩選條件",
      "You are connected. ": "已連線。", "Stop connecting": "停止連線", "Connect directly": "直接連線",
      "Use the console": "使用主控台", "Add a master list": "新增主列表", "Reading the server list…": "正在讀取伺服器列表…",
      "Connected to ": "已連線至 ", "Connecting to ": "正在連線至 ", "measuring": "正在測量",
      "No servers joined yet.": "尚未加入任何伺服器。", "Check the highlighted value range": "請檢查反白顯示的數值範圍",
      "Unsaved changes": "有未儲存的變更", "Loaded": "已載入", "Saved (used next launch).": "已儲存（下次啟動時生效）。",
      "Enter an address such as 127.0.0.1:30120 or play.example.com.": "請輸入位址，例如 127.0.0.1:30120 或 play.example.com。",
      "Start the server to see LAN/VPN addresses.": "啟動伺服器後即可查看區域網路/VPN 位址。", "Start the server to see the local status address.": "啟動伺服器後即可查看本機狀態位址。"
    }
  };

  const interfaceFixes = {
    en: {
      "Installation, launch and configuration": "Installation, launch and configuration",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Saved launch settings are used. F10 keeps control of live graphics settings.",
      "Start local server and play": "Start local server and play",
      "Current value:": "Current value:",
      "Available values:": "Available values:",
    },
    de: {
      "Installation, launch and configuration": "Installation, Start und Konfiguration",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Gespeicherte Starteinstellungen werden verwendet. F10 steuert weiterhin die Grafikeinstellungen im Spiel.",
      "Start local server and play": "Lokalen Server starten und spielen",
      "Current value:": "Aktueller Wert:", "Available values:": "Verfügbare Werte:",
    },
    fr: {
      "Installation, launch and configuration": "Installation, lancement et configuration",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Les paramètres enregistrés sont utilisés au lancement. F10 garde le contrôle des paramètres graphiques en jeu.",
      "Start local server and play": "Démarrer le serveur local et jouer",
      "Current value:": "Valeur actuelle :", "Available values:": "Valeurs disponibles :",
    },
    it: {
      "Installation, launch and configuration": "Installazione, avvio e configurazione",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Vengono usate le impostazioni di avvio salvate. F10 mantiene il controllo delle impostazioni grafiche durante il gioco.",
      "Start local server and play": "Avvia il server locale e gioca",
      "Current value:": "Valore attuale:", "Available values:": "Valori disponibili:",
    },
    ru: {
      "Installation, launch and configuration": "Установка, запуск и настройка",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Используются сохранённые параметры запуска. F10 управляет графикой непосредственно в игре.",
      "Start local server and play": "Запустить локальный сервер и играть",
      "Current value:": "Текущее значение:", "Available values:": "Доступные значения:",
    },
    es: {
      "Installation, launch and configuration": "Instalación, inicio y configuración",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Se usan los ajustes de inicio guardados. F10 mantiene el control de los gráficos durante el juego.",
      "Start local server and play": "Iniciar servidor local y jugar",
      "Current value:": "Valor actual:", "Available values:": "Valores disponibles:",
    },
    pl: {
      "Installation, launch and configuration": "Instalacja, uruchamianie i konfiguracja",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Używane są zapisane ustawienia uruchamiania. F10 nadal steruje ustawieniami grafiki w grze.",
      "Start local server and play": "Uruchom serwer lokalny i graj",
      "Current value:": "Bieżąca wartość:", "Available values:": "Dostępne wartości:",
    },
    "pt-BR": {
      "Installation, launch and configuration": "Instalação, inicialização e configuração",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "As configurações de inicialização salvas serão usadas. F10 continua controlando os gráficos durante o jogo.",
      "Start local server and play": "Iniciar servidor local e jogar",
      "Current value:": "Valor atual:", "Available values:": "Valores disponíveis:",
    },
    tr: {
      "Installation, launch and configuration": "Kurulum, başlatma ve yapılandırma",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "Kaydedilmiş başlatma ayarları kullanılır. Oyun içi grafik ayarlarını F10 yönetmeye devam eder.",
      "Start local server and play": "Yerel sunucuyu başlat ve oyna",
      "Current value:": "Geçerli değer:", "Available values:": "Kullanılabilir değerler:",
    },
    "zh-CN": {
      "Installation, launch and configuration": "安装、启动与配置",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "启动时使用已保存的设置；游戏运行后的画面设置仍由 F10 菜单控制。",
      "Start local server and play": "启动本地服务器并进入游戏",
      "Current value:": "当前值：", "Available values:": "可用值：",
    },
    "zh-TW": {
      "Installation, launch and configuration": "安裝、啟動與設定",
      "Saved launch settings are used. F10 keeps control of live graphics settings.": "啟動時使用已儲存的設定；遊戲執行後的畫面設定仍由 F10 選單控制。",
      "Start local server and play": "啟動本機伺服器並進入遊戲",
      "Current value:": "目前值：", "Available values:": "可用值：",
    },
  };

  const uiFixes = {
    de: {
      "Looked for in the usual places": "An den üblichen Orten gesucht",
      "What the runtime's own setup saved": "Vom Laufzeit-Setup gespeicherter Ordner",
      "The runtime's own choice": "Auswahl der Laufzeit",
      "Save and check": "Speichern und prüfen",
      "Run client scripts": "Clientskripte ausführen",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Mit „Speichern und prüfen“ oben werden alle Start- und Mehrspielereinstellungen gespeichert. Den Spielernamen legst du unter „Einstellungen“ fest.",
      "The connected server's Lua resources in the game host.": "Lua-Ressourcen des verbundenen Servers im Spiel-Host ausführen.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Verwalte deine Spielinstallation, starte einen lokalen Server und teste Sitzungen in einem Fenster. Mehrspieler im Spiel erfordert den zlarp-Build mit SixM-Host. Die Launcher-Konsole unterstützt außerdem einen separaten Headless-Client.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". Leer lassen, um Downloads, Desktop, Spiele und deinen Benutzerordner zu durchsuchen.",
      "Game settings · F10": "Spieleinstellungen · F10", "Server profile": "Serverprofil", "Server name": "Servername",
      "Bind address": "Bind-Adresse", "Port": "Port", "Save profile": "Profil speichern", "Monitor": "Überwachung",
      "Game addresses": "Spieladressen", "Status website": "Statusseite", "GM terminal": "GM-Terminal",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". Bots sind Protokoll-Clients ohne Oberfläche. Sichtbare Figuren benötigen Modellunterstützung im Spiel.",
      "Local server output": "Ausgabe des lokalen Servers", "GM command": "GM-Befehl", "Close console": "Konsole schließen",
      "Close (Esc)": "Schließen (Esc)", "Console (F8)": "Konsole (F8)", "Hide empty servers": "Leere Server ausblenden",
      "Hide full servers": "Volle Server ausblenden", "Refresh (F5)": "Aktualisieren (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Antwortzeit in Millisekunden. Helle Markierungen bedeuten geringe Entfernung.",
      "A server's ping is shown on a tint: the paler, the closer.": "Der Ping eines Servers wird farblich angezeigt: Je heller, desto näher.",
      "Remove from favourites": "Aus Favoriten entfernen", "Add to favourites": "Zu Favoriten hinzufügen", "Not a favourite": "Kein Favorit",
      "No favourites match.": "Keine Favoriten gefunden.", "Nothing recent matches.": "Keine passenden zuletzt besuchten Server.", "No server matches.": "Keine passenden Server.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Wähle einen Server und markiere ihn mit dem Stern. Favoriten werden direkt abgefragt und erscheinen auch ohne Eintrag in einer Serverliste.",
      "No master list is set": "Keine Masterliste eingerichtet", "The server list could not be read": "Serverliste konnte nicht gelesen werden",
      "No servers are listed right now": "Derzeit sind keine Server gelistet",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "Der Launcher liest Serveradressen aus einer Masterliste. Es ist keine eingerichtet. Es gibt drei Möglichkeiten, beizutreten.",
      "You can still join a server you know.": "Du kannst weiterhin einem bekannten Server beitreten.",
      "The master list answered and has no servers on it. You can still join a server you know.": "Die Masterliste hat geantwortet, enthält aber keine Server. Du kannst weiterhin einem bekannten Server beitreten.",
      "Press Refresh to try again, or change the list in": "Klicke auf „Aktualisieren“, um es erneut zu versuchen, oder ändere die Liste unter",
      "Not found": "Nicht gefunden", "Not stated by the package": "Im Paket nicht angegeben", "Cannot start": "Start nicht möglich",
      "Discard unsaved settings.ini changes?": "Nicht gespeicherte Änderungen an settings.ini verwerfen?", "Start the local server first.": "Starte zuerst den lokalen Server.",
      "Could not join": "Beitritt fehlgeschlagen", "Server": "Server", "Ping, ms": "Ping (ms)", "Installation": "Installation",
      "Mods": "Modifikationen", "Console": "Konsole", "Interface": "Oberfläche", "Runtime": "Laufzeit", "Upscaling": "Hochskalierung", "Frames": "Bilder", "Textures": "Texturen",
    },
    fr: {
      "Looked for in the usual places": "Recherché aux emplacements habituels",
      "What the runtime's own setup saved": "Dossier enregistré par la configuration du runtime",
      "The runtime's own choice": "Choix du runtime", "Save and check": "Enregistrer et vérifier", "Run client scripts": "Exécuter les scripts client",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Utilisez « Enregistrer et vérifier » ci-dessus pour sauvegarder les options de lancement et de multijoueur. Le nom du joueur se règle dans les paramètres.",
      "The connected server's Lua resources in the game host.": "Exécuter les ressources Lua du serveur connecté dans l’hôte de jeu.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Gérez l’installation du jeu, lancez un serveur local et testez des sessions depuis une seule fenêtre. Le multijoueur en jeu nécessite la version zlarp avec l’hôte SixM. La console prend aussi en charge un client sans interface séparé.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". Laissez vide pour rechercher dans Téléchargements, Bureau, Jeux et votre dossier utilisateur.",
      "Game settings · F10": "Paramètres du jeu · F10", "Server profile": "Profil du serveur", "Server name": "Nom du serveur",
      "Bind address": "Adresse d’écoute", "Port": "Port", "Save profile": "Enregistrer le profil", "Monitor": "Surveillance",
      "Game addresses": "Adresses de jeu", "Status website": "Site d’état", "GM terminal": "Terminal du MJ",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". Les bots sont des clients du protocole sans interface. Les personnages visibles nécessitent la prise en charge des modèles dans le jeu.",
      "Local server output": "Sortie du serveur local", "GM command": "Commande MJ", "Close console": "Fermer la console", "Close (Esc)": "Fermer (Échap)",
      "Console (F8)": "Console (F8)", "Hide empty servers": "Masquer les serveurs vides", "Hide full servers": "Masquer les serveurs complets", "Refresh (F5)": "Actualiser (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Temps aller-retour en millisecondes. Une teinte claire indique une faible latence.",
      "A server's ping is shown on a tint: the paler, the closer.": "La latence d’un serveur est indiquée par une teinte : plus elle est claire, plus elle est faible.",
      "Remove from favourites": "Retirer des favoris", "Add to favourites": "Ajouter aux favoris", "Not a favourite": "Pas dans les favoris",
      "No favourites match.": "Aucun favori correspondant.", "Nothing recent matches.": "Aucun serveur récent correspondant.", "No server matches.": "Aucun serveur correspondant.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Sélectionnez un serveur et cliquez sur l’étoile pour le conserver ici. Les favoris sont interrogés directement et apparaissent même s’ils ne figurent dans aucune liste.",
      "No master list is set": "Aucune liste principale configurée", "The server list could not be read": "Impossible de lire la liste des serveurs", "No servers are listed right now": "Aucun serveur n’est répertorié actuellement",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "Le launcher lit les adresses depuis une liste principale, mais aucune n’est configurée. Trois méthodes permettent de rejoindre un serveur.",
      "You can still join a server you know.": "Vous pouvez toujours rejoindre un serveur dont vous connaissez l’adresse.",
      "The master list answered and has no servers on it. You can still join a server you know.": "La liste principale a répondu, mais ne contient aucun serveur. Vous pouvez toujours en rejoindre un dont vous connaissez l’adresse.",
      "Press Refresh to try again, or change the list in": "Cliquez sur « Actualiser » pour réessayer, ou modifiez la liste dans",
      "Not found": "Introuvable", "Not stated by the package": "Non indiqué par le paquet", "Cannot start": "Impossible à démarrer",
      "Discard unsaved settings.ini changes?": "Abandonner les modifications non enregistrées de settings.ini ?", "Start the local server first.": "Démarrez d’abord le serveur local.",
      "Could not join": "Connexion impossible", "Server": "Serveur", "Ping, ms": "Ping (ms)", "Installation": "Installation", "Mods": "Mods",
      "Console": "Console", "Interface": "Interface", "Runtime": "Runtime", "Upscaling": "Mise à l’échelle", "Frames": "Images", "Textures": "Textures",
    },
    it: {
      "Looked for in the usual places": "Cercato nelle posizioni consuete", "What the runtime's own setup saved": "Cartella salvata dalla configurazione del runtime",
      "The runtime's own choice": "Scelta del runtime", "Save and check": "Salva e verifica", "Run client scripts": "Esegui script client",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Usa «Salva e verifica» qui sopra per salvare le opzioni di avvio e multiplayer. Il nome giocatore si configura in Impostazioni.",
      "The connected server's Lua resources in the game host.": "Esegui le risorse Lua del server connesso nell’host di gioco.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Gestisci l’installazione del gioco, avvia un server locale e prova le sessioni da un’unica finestra. Il multiplayer nel gioco richiede la build zlarp con l’host SixM. La console supporta anche un client headless separato.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". Lascia vuoto per cercare in Download, Desktop, Giochi e nella cartella utente.",
      "Game settings · F10": "Impostazioni di gioco · F10", "Server profile": "Profilo server", "Server name": "Nome server", "Bind address": "Indirizzo di ascolto",
      "Port": "Porta", "Save profile": "Salva profilo", "Monitor": "Monitoraggio", "Game addresses": "Indirizzi di gioco", "Status website": "Sito di stato", "GM terminal": "Terminale GM",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". I bot sono client del protocollo senza interfaccia. I personaggi visibili richiedono il supporto dei modelli nel gioco.",
      "Local server output": "Output del server locale", "GM command": "Comando GM", "Close console": "Chiudi console", "Close (Esc)": "Chiudi (Esc)", "Console (F8)": "Console (F8)",
      "Hide empty servers": "Nascondi server vuoti", "Hide full servers": "Nascondi server pieni", "Refresh (F5)": "Aggiorna (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Tempo di andata e ritorno in millisecondi. Una tonalità chiara indica bassa latenza.", "A server's ping is shown on a tint: the paler, the closer.": "Il ping del server è indicato da una tonalità: più è chiara, più la latenza è bassa.",
      "Remove from favourites": "Rimuovi dai preferiti", "Add to favourites": "Aggiungi ai preferiti", "Not a favourite": "Non tra i preferiti", "No favourites match.": "Nessun preferito corrispondente.",
      "Nothing recent matches.": "Nessun elemento recente corrispondente.", "No server matches.": "Nessun server corrispondente.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Seleziona un server e premi la stella per conservarlo qui. I preferiti vengono interrogati direttamente e compaiono anche se nessun elenco li riporta.",
      "No master list is set": "Nessun elenco principale configurato", "The server list could not be read": "Impossibile leggere l’elenco server", "No servers are listed right now": "Al momento non ci sono server nell’elenco",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "Il launcher legge gli indirizzi da un elenco principale, ma non ne è configurato nessuno. Ci sono tre modi per accedere.",
      "You can still join a server you know.": "Puoi comunque accedere a un server di cui conosci l’indirizzo.", "The master list answered and has no servers on it. You can still join a server you know.": "L’elenco principale ha risposto ma non contiene server. Puoi comunque accedere a un server di cui conosci l’indirizzo.",
      "Press Refresh to try again, or change the list in": "Premi «Aggiorna» per riprovare oppure modifica l’elenco in", "Not found": "Non trovato", "Not stated by the package": "Non specificato nel pacchetto", "Cannot start": "Impossibile avviare",
      "Discard unsaved settings.ini changes?": "Annullare le modifiche non salvate a settings.ini?", "Start the local server first.": "Avvia prima il server locale.", "Could not join": "Impossibile accedere",
      "Server": "Server", "Ping, ms": "Ping (ms)", "Installation": "Installazione", "Mods": "Mod", "Console": "Console", "Interface": "Interfaccia", "Runtime": "Runtime", "Upscaling": "Upscaling", "Frames": "Fotogrammi", "Textures": "Texture",
    },
    ru: {
      "Looked for in the usual places": "Поиск в стандартных папках", "What the runtime's own setup saved": "Папка, сохранённая настройкой среды",
      "The runtime's own choice": "Выбор среды", "Save and check": "Сохранить и проверить", "Run client scripts": "Запускать клиентские скрипты",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Нажмите «Сохранить и проверить», чтобы сохранить параметры запуска и сетевой игры. Имя игрока задаётся в настройках.",
      "The connected server's Lua resources in the game host.": "Запускать Lua-ресурсы подключённого сервера в игровом хосте.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Управляйте установкой игры, запускайте локальный сервер и проверяйте сеансы в одном окне. Для сетевой игры требуется сборка zlarp с хостом SixM. Консоль также поддерживает отдельный клиент без графического интерфейса.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". Оставьте поле пустым для поиска в папках «Загрузки», «Рабочий стол», «Игры» и домашней папке.",
      "Game settings · F10": "Настройки игры · F10", "Server profile": "Профиль сервера", "Server name": "Имя сервера", "Bind address": "Адрес привязки", "Port": "Порт",
      "Save profile": "Сохранить профиль", "Monitor": "Мониторинг", "Game addresses": "Игровые адреса", "Status website": "Сайт состояния", "GM terminal": "Терминал ГМ",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". Боты — клиенты протокола без графического интерфейса. Для отображения персонажей нужна поддержка моделей в игре.",
      "Local server output": "Вывод локального сервера", "GM command": "Команда ГМ", "Close console": "Закрыть консоль", "Close (Esc)": "Закрыть (Esc)", "Console (F8)": "Консоль (F8)",
      "Hide empty servers": "Скрыть пустые серверы", "Hide full servers": "Скрыть заполненные серверы", "Refresh (F5)": "Обновить (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Время отклика в миллисекундах. Светлый оттенок означает низкую задержку.", "A server's ping is shown on a tint: the paler, the closer.": "Пинг сервера обозначен оттенком: чем он светлее, тем меньше задержка.",
      "Remove from favourites": "Убрать из избранного", "Add to favourites": "Добавить в избранное", "Not a favourite": "Не в избранном", "No favourites match.": "Избранное не найдено.",
      "Nothing recent matches.": "Подходящих недавних серверов нет.", "No server matches.": "Подходящих серверов нет.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Выберите сервер и нажмите звезду, чтобы сохранить его здесь. Избранное запрашивается напрямую и показывается, даже если сервера нет в списках.",
      "No master list is set": "Главный список не задан", "The server list could not be read": "Не удалось прочитать список серверов", "No servers are listed right now": "Сейчас серверов в списке нет",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "Лаунчер получает адреса серверов из главного списка, но он не задан. Подключиться можно тремя способами.",
      "You can still join a server you know.": "Вы всё ещё можете подключиться к известному серверу.", "The master list answered and has no servers on it. You can still join a server you know.": "Главный список ответил, но серверов в нём нет. Вы всё ещё можете подключиться к известному серверу.",
      "Press Refresh to try again, or change the list in": "Нажмите «Обновить» или измените список в разделе", "Not found": "Не найдено", "Not stated by the package": "Не указано в пакете", "Cannot start": "Не удалось запустить",
      "Discard unsaved settings.ini changes?": "Отменить несохранённые изменения settings.ini?", "Start the local server first.": "Сначала запустите локальный сервер.", "Could not join": "Не удалось подключиться",
      "Server": "Сервер", "Ping, ms": "Пинг (мс)", "Installation": "Установка", "Mods": "Моды", "Console": "Консоль", "Interface": "Интерфейс", "Runtime": "Среда выполнения", "Upscaling": "Масштабирование", "Frames": "Кадры", "Textures": "Текстуры",
    },
    es: {
      "Looked for in the usual places": "Buscado en las ubicaciones habituales", "What the runtime's own setup saved": "Carpeta guardada por la configuración del runtime",
      "The runtime's own choice": "Elección del runtime", "Save and check": "Guardar y comprobar", "Run client scripts": "Ejecutar scripts del cliente",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Usa «Guardar y comprobar» para guardar las opciones de inicio y multijugador. El nombre del jugador se configura en Ajustes.",
      "The connected server's Lua resources in the game host.": "Ejecutar los recursos Lua del servidor conectado en el host del juego.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Administra la instalación del juego, inicia un servidor local y prueba sesiones desde una ventana. El multijugador dentro del juego requiere la versión de zlarp con el host de SixM. La consola también admite un cliente sin interfaz independiente.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". Déjalo vacío para buscar en Descargas, Escritorio, Juegos y tu carpeta de usuario.",
      "Game settings · F10": "Ajustes del juego · F10", "Server profile": "Perfil del servidor", "Server name": "Nombre del servidor", "Bind address": "Dirección de enlace", "Port": "Puerto",
      "Save profile": "Guardar perfil", "Monitor": "Supervisión", "Game addresses": "Direcciones del juego", "Status website": "Sitio de estado", "GM terminal": "Terminal de GM",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". Los bots son clientes del protocolo sin interfaz. Los personajes visibles requieren compatibilidad con modelos en el juego.",
      "Local server output": "Salida del servidor local", "GM command": "Comando de GM", "Close console": "Cerrar consola", "Close (Esc)": "Cerrar (Esc)", "Console (F8)": "Consola (F8)",
      "Hide empty servers": "Ocultar servidores vacíos", "Hide full servers": "Ocultar servidores llenos", "Refresh (F5)": "Actualizar (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Tiempo de ida y vuelta en milisegundos. Un tono claro indica poca latencia.", "A server's ping is shown on a tint: the paler, the closer.": "El ping del servidor se indica con un tono: cuanto más claro, menor latencia.",
      "Remove from favourites": "Quitar de favoritos", "Add to favourites": "Añadir a favoritos", "Not a favourite": "No es favorito", "No favourites match.": "Ningún favorito coincide.",
      "Nothing recent matches.": "No hay coincidencias recientes.", "No server matches.": "Ningún servidor coincide.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Selecciona un servidor y pulsa la estrella para guardarlo aquí. Los favoritos se consultan directamente y aparecen aunque ninguna lista los incluya.",
      "No master list is set": "No hay una lista principal configurada", "The server list could not be read": "No se pudo leer la lista de servidores", "No servers are listed right now": "No hay servidores en la lista ahora mismo",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "El launcher obtiene direcciones de una lista principal, pero no hay ninguna configurada. Hay tres formas de entrar.",
      "You can still join a server you know.": "Aún puedes unirte a un servidor cuya dirección conozcas.", "The master list answered and has no servers on it. You can still join a server you know.": "La lista principal respondió, pero no contiene servidores. Aún puedes unirte a uno cuya dirección conozcas.",
      "Press Refresh to try again, or change the list in": "Pulsa «Actualizar» para volver a intentarlo o cambia la lista en", "Not found": "No encontrado", "Not stated by the package": "No indicado por el paquete", "Cannot start": "No se puede iniciar",
      "Discard unsaved settings.ini changes?": "¿Descartar los cambios no guardados de settings.ini?", "Start the local server first.": "Inicia primero el servidor local.", "Could not join": "No se pudo conectar",
      "Server": "Servidor", "Ping, ms": "Ping (ms)", "Installation": "Instalación", "Mods": "Mods", "Console": "Consola", "Interface": "Interfaz", "Runtime": "Runtime", "Upscaling": "Reescalado", "Frames": "Fotogramas", "Textures": "Texturas",
    },
    pl: {
      "Looked for in the usual places": "Szukano w typowych lokalizacjach", "What the runtime's own setup saved": "Folder zapisany przez konfigurację środowiska",
      "The runtime's own choice": "Wybór środowiska", "Save and check": "Zapisz i sprawdź", "Run client scripts": "Uruchamiaj skrypty klienta",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Wybierz „Zapisz i sprawdź”, aby zapisać opcje uruchamiania i gry wieloosobowej. Nazwę gracza ustawisz w Ustawieniach.",
      "The connected server's Lua resources in the game host.": "Uruchamiaj zasoby Lua połączonego serwera w hoście gry.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Zarządzaj instalacją gry, uruchamiaj lokalny serwer i testuj sesje w jednym oknie. Gra wieloosobowa w grze wymaga kompilacji zlarp z hostem SixM. Konsola obsługuje też osobnego klienta bez interfejsu.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". Pozostaw puste, aby szukać w Pobranych, na Pulpicie, w Grach i folderze użytkownika.",
      "Game settings · F10": "Ustawienia gry · F10", "Server profile": "Profil serwera", "Server name": "Nazwa serwera", "Bind address": "Adres nasłuchiwania", "Port": "Port",
      "Save profile": "Zapisz profil", "Monitor": "Monitor", "Game addresses": "Adresy gry", "Status website": "Strona stanu", "GM terminal": "Terminal GM",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". Boty są klientami protokołu bez interfejsu. Widoczne postacie wymagają obsługi modeli po stronie gry.",
      "Local server output": "Wyjście serwera lokalnego", "GM command": "Polecenie GM", "Close console": "Zamknij konsolę", "Close (Esc)": "Zamknij (Esc)", "Console (F8)": "Konsola (F8)",
      "Hide empty servers": "Ukryj puste serwery", "Hide full servers": "Ukryj pełne serwery", "Refresh (F5)": "Odśwież (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Czas odpowiedzi w milisekundach. Jasny kolor oznacza niskie opóźnienie.", "A server's ping is shown on a tint: the paler, the closer.": "Ping serwera oznacza kolor: im jaśniejszy, tym mniejsze opóźnienie.",
      "Remove from favourites": "Usuń z ulubionych", "Add to favourites": "Dodaj do ulubionych", "Not a favourite": "Nie jest ulubiony", "No favourites match.": "Brak pasujących ulubionych.",
      "Nothing recent matches.": "Brak pasujących ostatnich serwerów.", "No server matches.": "Brak pasujących serwerów.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Wybierz serwer i kliknij gwiazdkę, aby zachować go tutaj. Ulubione są sprawdzane bezpośrednio, więc pojawią się nawet bez wpisu na liście.",
      "No master list is set": "Nie wybrano listy głównej", "The server list could not be read": "Nie udało się odczytać listy serwerów", "No servers are listed right now": "Obecnie brak serwerów na liście",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "Launcher pobiera adresy z listy głównej, ale żadnej nie ustawiono. Możesz dołączyć na trzy sposoby.",
      "You can still join a server you know.": "Nadal możesz dołączyć do znanego serwera.", "The master list answered and has no servers on it. You can still join a server you know.": "Lista główna odpowiedziała, ale nie zawiera serwerów. Nadal możesz dołączyć do znanego serwera.",
      "Press Refresh to try again, or change the list in": "Kliknij „Odśwież”, aby spróbować ponownie, lub zmień listę w", "Not found": "Nie znaleziono", "Not stated by the package": "Nie podano w pakiecie", "Cannot start": "Nie można uruchomić",
      "Discard unsaved settings.ini changes?": "Odrzucić niezapisane zmiany settings.ini?", "Start the local server first.": "Najpierw uruchom serwer lokalny.", "Could not join": "Nie udało się dołączyć",
      "Server": "Serwer", "Ping, ms": "Ping (ms)", "Installation": "Instalacja", "Mods": "Mody", "Console": "Konsola", "Interface": "Interfejs", "Runtime": "Środowisko", "Upscaling": "Skalowanie obrazu", "Frames": "Klatki", "Textures": "Tekstury",
    },
    "pt-BR": {
      "Looked for in the usual places": "Procurado nos locais habituais", "What the runtime's own setup saved": "Pasta salva pela configuração do runtime",
      "The runtime's own choice": "Escolha do runtime", "Save and check": "Salvar e verificar", "Run client scripts": "Executar scripts do cliente",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Use “Salvar e verificar” acima para salvar as opções de inicialização e multijogador. O nome do jogador é definido em Configurações.",
      "The connected server's Lua resources in the game host.": "Executar os recursos Lua do servidor conectado no host do jogo.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Gerencie a instalação do jogo, inicie um servidor local e teste sessões em uma única janela. O multijogador no jogo requer a versão do zlarp com o host SixM. O console também aceita um cliente headless separado.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". Deixe vazio para procurar em Downloads, Área de Trabalho, Jogos e na pasta do usuário.",
      "Game settings · F10": "Configurações do jogo · F10", "Server profile": "Perfil do servidor", "Server name": "Nome do servidor", "Bind address": "Endereço de escuta", "Port": "Porta",
      "Save profile": "Salvar perfil", "Monitor": "Monitoramento", "Game addresses": "Endereços do jogo", "Status website": "Site de status", "GM terminal": "Terminal do GM",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". Bots são clientes do protocolo sem interface. Personagens visíveis precisam de suporte a modelos no jogo.",
      "Local server output": "Saída do servidor local", "GM command": "Comando do GM", "Close console": "Fechar console", "Close (Esc)": "Fechar (Esc)", "Console (F8)": "Console (F8)",
      "Hide empty servers": "Ocultar servidores vazios", "Hide full servers": "Ocultar servidores cheios", "Refresh (F5)": "Atualizar (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Tempo de ida e volta em milissegundos. Um tom claro indica baixa latência.", "A server's ping is shown on a tint: the paler, the closer.": "O ping do servidor é indicado por uma cor: quanto mais clara, menor a latência.",
      "Remove from favourites": "Remover dos favoritos", "Add to favourites": "Adicionar aos favoritos", "Not a favourite": "Não é favorito", "No favourites match.": "Nenhum favorito correspondente.",
      "Nothing recent matches.": "Nenhum item recente correspondente.", "No server matches.": "Nenhum servidor correspondente.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Selecione um servidor e pressione a estrela para mantê-lo aqui. Os favoritos são consultados diretamente e aparecem mesmo sem constarem em uma lista.",
      "No master list is set": "Nenhuma lista principal configurada", "The server list could not be read": "Não foi possível ler a lista de servidores", "No servers are listed right now": "Não há servidores na lista agora",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "O launcher lê endereços de uma lista principal, mas nenhuma foi configurada. Há três formas de entrar.",
      "You can still join a server you know.": "Você ainda pode entrar em um servidor que conhece.", "The master list answered and has no servers on it. You can still join a server you know.": "A lista principal respondeu, mas não contém servidores. Você ainda pode entrar em um servidor conhecido.",
      "Press Refresh to try again, or change the list in": "Pressione “Atualizar” para tentar novamente ou altere a lista em", "Not found": "Não encontrado", "Not stated by the package": "Não informado pelo pacote", "Cannot start": "Não foi possível iniciar",
      "Discard unsaved settings.ini changes?": "Descartar as alterações não salvas de settings.ini?", "Start the local server first.": "Inicie o servidor local primeiro.", "Could not join": "Não foi possível entrar",
      "Server": "Servidor", "Ping, ms": "Ping (ms)", "Installation": "Instalação", "Mods": "Mods", "Console": "Console", "Interface": "Interface", "Runtime": "Runtime", "Upscaling": "Redimensionamento", "Frames": "Quadros", "Textures": "Texturas",
    },
    tr: {
      "Looked for in the usual places": "Bilinen konumlarda arandı", "What the runtime's own setup saved": "Çalışma zamanı kurulumunun kaydettiği klasör",
      "The runtime's own choice": "Çalışma zamanının seçimi", "Save and check": "Kaydet ve denetle", "Run client scripts": "İstemci betiklerini çalıştır",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "Başlatma ve çok oyunculu seçeneklerini kaydetmek için yukarıdaki “Kaydet ve denetle”yi kullan. Oyuncu adı Ayarlar'dan yapılandırılır.",
      "The connected server's Lua resources in the game host.": "Bağlı sunucunun Lua kaynaklarını oyun ana bilgisayarında çalıştır.",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": ". Oyun kurulumunu yönet, yerel sunucu başlat ve oturumları tek pencereden sına. Oyun içi çok oyunculu için SixM ana bilgisayarı bulunan zlarp derlemesi gerekir. Başlatıcı konsolu ayrıca ayrı bir arayüzsüz istemciyi destekler.",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": ". İndirilenler, Masaüstü, Oyunlar ve kullanıcı klasöründe aramak için boş bırak.",
      "Game settings · F10": "Oyun ayarları · F10", "Server profile": "Sunucu profili", "Server name": "Sunucu adı", "Bind address": "Bağlama adresi", "Port": "Bağlantı noktası",
      "Save profile": "Profili kaydet", "Monitor": "İzleme", "Game addresses": "Oyun adresleri", "Status website": "Durum sitesi", "GM terminal": "GM terminali",
      ". Bots are headless protocol clients; visible characters require game-side model support.": ". Botlar arayüzsüz protokol istemcileridir. Görünür karakterler için oyunun model desteği gerekir.",
      "Local server output": "Yerel sunucu çıktısı", "GM command": "GM komutu", "Close console": "Konsolu kapat", "Close (Esc)": "Kapat (Esc)", "Console (F8)": "Konsol (F8)",
      "Hide empty servers": "Boş sunucuları gizle", "Hide full servers": "Dolu sunucuları gizle", "Refresh (F5)": "Yenile (F5)",
      "Round trip in milliseconds. Shallow water is close.": "Milisaniye cinsinden gidiş-dönüş süresi. Açık renk düşük gecikmeyi gösterir.", "A server's ping is shown on a tint: the paler, the closer.": "Sunucu pingi renkle gösterilir: renk ne kadar açıksa gecikme o kadar düşüktür.",
      "Remove from favourites": "Favorilerden kaldır", "Add to favourites": "Favorilere ekle", "Not a favourite": "Favori değil", "No favourites match.": "Eşleşen favori yok.", "Nothing recent matches.": "Eşleşen son sunucu yok.", "No server matches.": "Eşleşen sunucu yok.",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "Bir sunucu seçip yıldız düğmesine basarak burada tut. Favoriler doğrudan sorgulanır ve hiçbir listede yer almasalar bile görünür.",
      "No master list is set": "Ana liste ayarlanmamış", "The server list could not be read": "Sunucu listesi okunamadı", "No servers are listed right now": "Şu anda listelenen sunucu yok",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "Başlatıcı sunucu adreslerini ana listeden alır, ancak henüz liste ayarlanmamış. Katılmanın üç yolu var.",
      "You can still join a server you know.": "Adresini bildiğin bir sunucuya yine de katılabilirsin.", "The master list answered and has no servers on it. You can still join a server you know.": "Ana liste yanıt verdi ancak sunucu içermiyor. Adresini bildiğin bir sunucuya yine de katılabilirsin.",
      "Press Refresh to try again, or change the list in": "Yeniden denemek için “Yenile”ye bas veya listeyi şurada değiştir:", "Not found": "Bulunamadı", "Not stated by the package": "Paket tarafından belirtilmemiş", "Cannot start": "Başlatılamıyor",
      "Discard unsaved settings.ini changes?": "Kaydedilmemiş settings.ini değişiklikleri atılsın mı?", "Start the local server first.": "Önce yerel sunucuyu başlat.", "Could not join": "Katılınamadı",
      "Server": "Sunucu", "Ping, ms": "Ping (ms)", "Installation": "Kurulum", "Mods": "Modlar", "Console": "Konsol", "Interface": "Arayüz", "Runtime": "Çalışma zamanı", "Upscaling": "Yükseltme", "Frames": "Kareler", "Textures": "Dokular",
    },
    "zh-CN": {
      "Looked for in the usual places": "已在常见位置查找", "What the runtime's own setup saved": "运行时安装程序保存的目录", "The runtime's own choice": "使用运行时默认选项",
      "Save and check": "保存并检查", "Run client scripts": "运行客户端脚本",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "使用上方“保存并检查”保存启动和联机选项。玩家名称请在“设置”中配置。",
      "The connected server's Lua resources in the game host.": "在游戏主机中运行已连接服务器的 Lua 资源。",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": "。在一个窗口中管理游戏安装、运行本地服务器并测试会话。游戏内联机需要包含 SixM 主机的 zlarp 版本。启动器控制台也支持独立的无头客户端。",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": "。留空则在下载、桌面、游戏和用户目录中查找。",
      "Game settings · F10": "游戏设置 · F10", "Server profile": "服务器配置", "Server name": "服务器名称", "Bind address": "监听地址", "Port": "端口",
      "Save profile": "保存配置", "Monitor": "运行监控", "Game addresses": "游戏连接地址", "Status website": "状态网页", "GM terminal": "GM 终端",
      ". Bots are headless protocol clients; visible characters require game-side model support.": "。机器人是无界面的协议客户端；要显示角色模型，需要游戏端支持。",
      "Local server output": "本地服务器输出", "GM command": "GM 命令", "Close console": "关闭控制台", "Close (Esc)": "关闭（Esc）", "Console (F8)": "控制台（F8）",
      "Hide empty servers": "隐藏空服务器", "Hide full servers": "隐藏已满服务器", "Refresh (F5)": "刷新（F5）",
      "Round trip in milliseconds. Shallow water is close.": "往返时间，单位为毫秒。颜色越浅表示延迟越低。", "A server's ping is shown on a tint: the paler, the closer.": "服务器延迟以颜色显示：颜色越浅，延迟越低。",
      "Remove from favourites": "从收藏中移除", "Add to favourites": "添加到收藏", "Not a favourite": "未收藏", "No favourites match.": "没有匹配的收藏服务器。", "Nothing recent matches.": "没有匹配的最近访问记录。", "No server matches.": "没有匹配的服务器。",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "选择服务器并点击星标即可收藏。收藏的服务器会单独查询，即使未出现在任何列表中也会显示。",
      "No master list is set": "尚未设置主服务器列表", "The server list could not be read": "无法读取服务器列表", "No servers are listed right now": "当前列表中没有服务器",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "启动器从主服务器列表读取地址，但目前尚未设置列表。你仍可通过以下三种方式加入服务器。",
      "You can still join a server you know.": "你仍可以加入已知地址的服务器。", "The master list answered and has no servers on it. You can still join a server you know.": "主服务器列表已响应，但其中没有服务器。你仍可以加入已知地址的服务器。",
      "Press Refresh to try again, or change the list in": "按“刷新”重试，或前往以下位置更改列表：", "Not found": "未找到", "Not stated by the package": "软件包未提供此信息", "Cannot start": "无法启动",
      "Discard unsaved settings.ini changes?": "放弃尚未保存的 settings.ini 更改？", "Start the local server first.": "请先启动本地服务器。", "Could not join": "无法加入",
      "Server": "服务器", "Ping, ms": "延迟（毫秒）", "Installation": "安装", "Mods": "模组", "Console": "控制台", "Interface": "界面", "Runtime": "运行时", "Upscaling": "超分辨率", "Frames": "帧数", "Textures": "纹理",
    },
    "zh-TW": {
      "Looked for in the usual places": "已在常見位置搜尋", "What the runtime's own setup saved": "執行階段安裝程式儲存的資料夾", "The runtime's own choice": "使用執行階段預設選項",
      "Save and check": "儲存並檢查", "Run client scripts": "執行用戶端指令碼",
      "Use Save and check above to save all launch and multiplayer choices. Player name is configured in Settings.": "使用上方的「儲存並檢查」儲存啟動與連線選項。玩家名稱請在「設定」中配置。",
      "The connected server's Lua resources in the game host.": "在遊戲主機中執行已連線伺服器的 Lua 資源。",
      ". Manage your game installation, run a local server, and test sessions from one window. In-game multiplayer requires the zlarp build with the SixM host. The launcher console also supports a separate headless client.": "。在同一個視窗中管理遊戲安裝、執行本機伺服器並測試工作階段。遊戲內連線需要含有 SixM 主機的 zlarp 版本。啟動器主控台也支援獨立的無頭用戶端。",
      ". Leave empty to look in Downloads, Desktop, Games and your home folder.": "。留白會在下載、桌面、遊戲與使用者資料夾中搜尋。",
      "Game settings · F10": "遊戲設定 · F10", "Server profile": "伺服器設定檔", "Server name": "伺服器名稱", "Bind address": "監聽位址", "Port": "連接埠",
      "Save profile": "儲存設定檔", "Monitor": "監控", "Game addresses": "遊戲連線位址", "Status website": "狀態網站", "GM terminal": "GM 終端機",
      ". Bots are headless protocol clients; visible characters require game-side model support.": "。機器人是無介面的通訊協定用戶端；顯示角色模型需要遊戲端支援。",
      "Local server output": "本機伺服器輸出", "GM command": "GM 指令", "Close console": "關閉主控台", "Close (Esc)": "關閉（Esc）", "Console (F8)": "主控台（F8）",
      "Hide empty servers": "隱藏空伺服器", "Hide full servers": "隱藏已滿伺服器", "Refresh (F5)": "重新整理（F5）",
      "Round trip in milliseconds. Shallow water is close.": "往返時間，單位為毫秒。顏色越淺表示延遲越低。", "A server's ping is shown on a tint: the paler, the closer.": "伺服器延遲以顏色表示：顏色越淺，延遲越低。",
      "Remove from favourites": "從收藏中移除", "Add to favourites": "加入收藏", "Not a favourite": "未收藏", "No favourites match.": "沒有符合的收藏伺服器。", "Nothing recent matches.": "沒有符合的最近瀏覽記錄。", "No server matches.": "沒有符合的伺服器。",
      "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them.": "選取伺服器並按下星號即可收藏。收藏項目會直接查詢，即使未出現在任何清單中也會顯示。",
      "No master list is set": "尚未設定主伺服器清單", "The server list could not be read": "無法讀取伺服器清單", "No servers are listed right now": "目前清單中沒有伺服器",
      "The launcher reads server addresses from a master list, and none is set. There are three ways in.": "啟動器會從主伺服器清單讀取位址，但目前尚未設定清單。你仍可透過以下三種方式加入伺服器。",
      "You can still join a server you know.": "你仍可加入已知位址的伺服器。", "The master list answered and has no servers on it. You can still join a server you know.": "主伺服器清單已回應，但其中沒有伺服器。你仍可加入已知位址的伺服器。",
      "Press Refresh to try again, or change the list in": "按下「重新整理」重試，或前往以下位置變更清單：", "Not found": "找不到", "Not stated by the package": "套件未提供此資訊", "Cannot start": "無法啟動",
      "Discard unsaved settings.ini changes?": "放棄尚未儲存的 settings.ini 變更？", "Start the local server first.": "請先啟動本機伺服器。", "Could not join": "無法加入",
      "Server": "伺服器", "Ping, ms": "延遲（毫秒）", "Installation": "安裝", "Mods": "模組", "Console": "主控台", "Interface": "介面", "Runtime": "執行階段", "Upscaling": "升頻", "Frames": "影格", "Textures": "紋理",
    },
  };

  const uiLabels = {
    de: { "Server": "Spielserver", "Installation": "Einrichtung", "Port": "Netzwerkport", "Ping": "Latenz", "Favourite": "Favorit", "pre-alpha": "Vorabversion", "The server uses TLS": "Der Server verwendet TLS", "Type": "Eingabe", "Command": "Befehl", "Sections": "Bereiche", "zlarp (SixM hook)": "zlarp (SixM-Spiel-Host)", "Run the connected server's Lua resources in the game host.": "Lua-Ressourcen des verbundenen Servers im Spiel-Host ausführen.", "Console (F8)": "Konsole (F8)" },
    fr: { "Ping": "Latence", "Favourite": "Favori", "pre-alpha": "pré-alpha", "The server uses TLS": "Le serveur utilise TLS", "Type": "Saisie", "Command": "Commande", "Sections": "Rubriques", "zlarp (SixM hook)": "zlarp (hôte de jeu SixM)", "Run the connected server's Lua resources in the game host.": "Exécuter les ressources Lua du serveur connecté dans l’hôte de jeu.", "Console": "Console", "Interface": "Interface", "Installation": "Installation", "Runtime": "Environnement d’exécution", "Mods": "Modifications", "Textures": "Textures", "Console (F8)": "Console · F8", "Port": "Port" },
    it: { "Ping": "Latenza", "Favourite": "Preferito", "pre-alpha": "versione preliminare", "The server uses TLS": "Il server usa TLS", "Type": "Inserisci", "Command": "Comando", "Sections": "Sezioni", "zlarp (SixM hook)": "zlarp (host di gioco SixM)", "Run the connected server's Lua resources in the game host.": "Esegui le risorse Lua del server connesso nell’host di gioco.", "Console": "Console", "Server": "Server", "Runtime": "Ambiente runtime", "Upscaling": "Ridimensionamento", "Console (F8)": "Console · F8" },
    ru: { "Ping": "Пинг", "Favourite": "Избранное", "pre-alpha": "предварительная версия", "The server uses TLS": "Сервер использует TLS", "Type": "Ввод", "Command": "Команда", "Sections": "Разделы", "zlarp (SixM hook)": "zlarp (игровой хост SixM)", "Run the connected server's Lua resources in the game host.": "Запускать Lua-ресурсы подключённого сервера в игровом хосте." },
    es: { "Ping": "Latencia", "Favourite": "Favorito", "pre-alpha": "prealfa", "The server uses TLS": "El servidor usa TLS", "Type": "Escribe", "Command": "Comando", "Sections": "Secciones", "zlarp (SixM hook)": "zlarp (host de juego de SixM)", "Run the connected server's Lua resources in the game host.": "Ejecutar los recursos Lua del servidor conectado en el host del juego.", "Runtime": "Entorno de ejecución", "Mods": "Modificaciones" },
    pl: { "Ping": "Opóźnienie", "Favourite": "Ulubiony", "pre-alpha": "wersja przedpremierowa", "The server uses TLS": "Serwer używa TLS", "Type": "Wpisz", "Command": "Polecenie", "Sections": "Sekcje", "zlarp (SixM hook)": "zlarp (host gry SixM)", "Run the connected server's Lua resources in the game host.": "Uruchamiaj zasoby Lua połączonego serwera w hoście gry.", "Port": "Port", "Monitor": "Monitoring" },
    "pt-BR": { "Ping": "Latência", "Favourite": "Favorito", "pre-alpha": "pré-alfa", "The server uses TLS": "O servidor usa TLS", "Type": "Digite", "Command": "Comando", "Sections": "Seções", "zlarp (SixM hook)": "zlarp (host de jogo do SixM)", "Run the connected server's Lua resources in the game host.": "Executar os recursos Lua do servidor conectado no host do jogo.", "Console": "Console", "Interface": "Interface", "Runtime": "Ambiente de execução", "Mods": "Modificações", "Console (F8)": "Console · F8" },
    tr: { "Ping": "Gecikme", "Favourite": "Favori", "pre-alpha": "ön sürüm", "The server uses TLS": "Sunucu TLS kullanıyor", "Type": "Yaz", "Command": "Komut", "Sections": "Bölümler", "zlarp (SixM hook)": "zlarp (SixM oyun ana bilgisayarı)", "Run the connected server's Lua resources in the game host.": "Bağlı sunucunun Lua kaynaklarını oyun ana bilgisayarında çalıştır." },
    "zh-CN": { "Ping": "延迟", "Favourite": "收藏", "pre-alpha": "预览版", "The server uses TLS": "服务器使用 TLS", "Type": "输入", "Command": "命令", "Sections": "分区", "zlarp (SixM hook)": "zlarp（SixM 游戏内主机）", "Run the connected server's Lua resources in the game host.": "在游戏主机中运行已连接服务器的 Lua 资源。" },
    "zh-TW": { "Ping": "延遲", "Favourite": "收藏", "pre-alpha": "預覽版", "The server uses TLS": "伺服器使用 TLS", "Type": "輸入", "Command": "指令", "Sections": "區段", "zlarp (SixM hook)": "zlarp（SixM 遊戲內主機）", "Run the connected server's Lua resources in the game host.": "在遊戲主機中執行已連線伺服器的 Lua 資源。" },
  };

  const uiDynamic = {
    de: {
      "Servers: {servers} · players online: {players}": "Server: {servers} · Spieler online: {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Server: {servers} · Spieler online: {players} · insgesamt: {total}",
      "Joined servers in Recent: {count}": "Zuletzt beigetretene Server: {count}",
      "The server list at {url} could not be read ({reason}).": "Die Serverliste unter {url} konnte nicht gelesen werden ({reason}).",
      "A server list could not be read ({reason}).": "Eine Serverliste konnte nicht gelesen werden ({reason}).",
      "Could not join: {reason}": "Beitritt fehlgeschlagen: {reason}",
    },
    fr: {
      "Servers: {servers} · players online: {players}": "Serveurs : {servers} · joueurs en ligne : {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Serveurs : {servers} · joueurs en ligne : {players} · total : {total}",
      "Joined servers in Recent: {count}": "Serveurs récemment rejoints : {count}",
      "The server list at {url} could not be read ({reason}).": "La liste de serveurs à l’adresse {url} est illisible ({reason}).",
      "A server list could not be read ({reason}).": "Une liste de serveurs est illisible ({reason}).",
      "Could not join: {reason}": "Connexion impossible : {reason}",
    },
    it: {
      "Servers: {servers} · players online: {players}": "Server: {servers} · giocatori online: {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Server: {servers} · giocatori online: {players} · totale: {total}",
      "Joined servers in Recent: {count}": "Server visitati di recente: {count}",
      "The server list at {url} could not be read ({reason}).": "Impossibile leggere l’elenco server su {url} ({reason}).",
      "A server list could not be read ({reason}).": "Impossibile leggere un elenco server ({reason}).",
      "Could not join: {reason}": "Impossibile accedere: {reason}",
    },
    ru: {
      "Servers: {servers} · players online: {players}": "Серверов: {servers} · игроков в сети: {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Серверов: {servers} · игроков в сети: {players} · всего: {total}",
      "Joined servers in Recent: {count}": "Недавно посещённых серверов: {count}",
      "The server list at {url} could not be read ({reason}).": "Не удалось прочитать список серверов {url} ({reason}).",
      "A server list could not be read ({reason}).": "Не удалось прочитать список серверов ({reason}).",
      "Could not join: {reason}": "Не удалось подключиться: {reason}",
    },
    es: {
      "Servers: {servers} · players online: {players}": "Servidores: {servers} · jugadores conectados: {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Servidores: {servers} · jugadores conectados: {players} · total: {total}",
      "Joined servers in Recent: {count}": "Servidores visitados recientemente: {count}",
      "The server list at {url} could not be read ({reason}).": "No se pudo leer la lista de servidores de {url} ({reason}).",
      "A server list could not be read ({reason}).": "No se pudo leer una lista de servidores ({reason}).",
      "Could not join: {reason}": "No se pudo conectar: {reason}",
    },
    pl: {
      "Servers: {servers} · players online: {players}": "Serwery: {servers} · gracze online: {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Serwery: {servers} · gracze online: {players} · łącznie: {total}",
      "Joined servers in Recent: {count}": "Ostatnio odwiedzone serwery: {count}",
      "The server list at {url} could not be read ({reason}).": "Nie udało się odczytać listy serwerów pod adresem {url} ({reason}).",
      "A server list could not be read ({reason}).": "Nie udało się odczytać listy serwerów ({reason}).",
      "Could not join: {reason}": "Nie udało się dołączyć: {reason}",
    },
    "pt-BR": {
      "Servers: {servers} · players online: {players}": "Servidores: {servers} · jogadores online: {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Servidores: {servers} · jogadores online: {players} · total: {total}",
      "Joined servers in Recent: {count}": "Servidores acessados recentemente: {count}",
      "The server list at {url} could not be read ({reason}).": "Não foi possível ler a lista de servidores em {url} ({reason}).",
      "A server list could not be read ({reason}).": "Não foi possível ler uma lista de servidores ({reason}).",
      "Could not join: {reason}": "Não foi possível entrar: {reason}",
    },
    tr: {
      "Servers: {servers} · players online: {players}": "Sunucular: {servers} · çevrimiçi oyuncular: {players}",
      "Servers: {servers} · players online: {players} · {total} total": "Sunucular: {servers} · çevrimiçi oyuncular: {players} · toplam: {total}",
      "Joined servers in Recent: {count}": "Son ziyaret edilen sunucular: {count}",
      "The server list at {url} could not be read ({reason}).": "{url} adresindeki sunucu listesi okunamadı ({reason}).",
      "A server list could not be read ({reason}).": "Bir sunucu listesi okunamadı ({reason}).",
      "Could not join: {reason}": "Katılınamadı: {reason}",
    },
    "zh-CN": {
      "Servers: {servers} · players online: {players}": "服务器：{servers} · 在线玩家：{players}",
      "Servers: {servers} · players online: {players} · {total} total": "服务器：{servers} · 在线玩家：{players} · 总计：{total}",
      "Joined servers in Recent: {count}": "最近加入的服务器：{count}",
      "The server list at {url} could not be read ({reason}).": "无法读取 {url} 的服务器列表（{reason}）。",
      "A server list could not be read ({reason}).": "无法读取服务器列表（{reason}）。",
      "Could not join: {reason}": "无法加入：{reason}",
    },
    "zh-TW": {
      "Servers: {servers} · players online: {players}": "伺服器：{servers} · 線上玩家：{players}",
      "Servers: {servers} · players online: {players} · {total} total": "伺服器：{servers} · 線上玩家：{players} · 總計：{total}",
      "Joined servers in Recent: {count}": "最近加入的伺服器：{count}",
      "The server list at {url} could not be read ({reason}).": "無法讀取 {url} 的伺服器清單（{reason}）。",
      "A server list could not be read ({reason}).": "無法讀取伺服器清單（{reason}）。",
      "Could not join: {reason}": "無法加入：{reason}",
    },
  };

  const originals = new WeakMap();
  let mode = localStorage.getItem("sixm.language") || "system";
  if (mode !== "system" && !supported.has(mode.toLowerCase())) mode = "system";
  let appliedLocale = null;

  function systemLanguage() {
    for (const raw of navigator.languages?.length ? navigator.languages : [navigator.language || "en"]) {
      const tag = raw.replaceAll("_", "-");
      const exact = supported.get(tag.toLowerCase());
      if (exact) return exact;
      if (/^zh-(hant|tw|hk|mo)/i.test(tag)) return "zh-TW";
      if (/^zh-(hans|cn|sg)/i.test(tag)) return "zh-CN";
      const base = supported.get(tag.split("-")[0].toLowerCase());
      if (base) return base;
    }
    return "en";
  }

  function current() { return mode === "system" ? systemLanguage() : supported.get(mode.toLowerCase()) || "en"; }

  function translation(locale, phrase) {
    return uiDynamic[locale]?.[phrase] ?? uiLabels[locale]?.[phrase] ?? uiFixes[locale]?.[phrase] ?? interfaceFixes[locale]?.[phrase] ?? live[locale]?.[phrase] ?? extended[locale]?.[phrase] ?? codes[locale]?.[phrase] ?? extra[locale]?.[phrase];
  }

  function translateNode(node, locale) {
    const previous = originals.get(node);
    const value = node.nodeValue;
    const sourceText = previous && value === previous.translated ? previous.source : value;
    const trimmed = sourceText.trim();
    if (!trimmed) return;
    const exactTranslation = translation(locale, sourceText);
    const match = exactTranslation === undefined ? trimmed : sourceText;
    const translatedText = exactTranslation ?? translation(locale, trimmed);
    if (translatedText === undefined || translatedText === sourceText) {
      if (previous && value !== sourceText) node.nodeValue = sourceText;
      originals.set(node, { source: sourceText, translated: sourceText });
      return;
    }
    const start = sourceText.indexOf(match);
    const result = sourceText.slice(0, start) + translatedText + sourceText.slice(start + match.length);
    originals.set(node, { source: sourceText, translated: result });
    if (value !== result) node.nodeValue = result;
  }

  function translateAttribute(element, name, locale) {
    const saved = originals.get(element) || {};
    const record = saved[name];
    const value = element.getAttribute(name);
    if (value === null) return;
    const sourceText = record && value === record.translated ? record.source : value;
    const target = translation(locale, sourceText) ?? translation(locale, sourceText.trim());
    const translatedText = target === undefined ? sourceText : target;
    saved[name] = { source: sourceText, translated: translatedText };
    originals.set(element, saved);
    if (value !== translatedText) element.setAttribute(name, translatedText);
  }

  function scan(root, locale) {
    if (root.nodeType === Node.TEXT_NODE) return translateNode(root, locale);
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    const elements = root.nodeType === Node.DOCUMENT_NODE ? [root.documentElement, ...root.querySelectorAll("*")] : [root, ...root.querySelectorAll("*")];
    for (const element of elements) {
      if (!element) continue;
      for (const name of ["title", "placeholder", "aria-label"]) translateAttribute(element, name, locale);
      for (const child of element.childNodes) if (child.nodeType === Node.TEXT_NODE) translateNode(child, locale);
    }
  }

  function apply() {
    const locale = current();
    const changed = appliedLocale !== locale;
    appliedLocale = locale;
    document.documentElement.lang = locale;
    scan(document, locale);
    const picker = document.getElementById("ui-language");
    if (picker && picker.value !== mode) picker.value = mode;
    if (changed) window.dispatchEvent(new CustomEvent("sixm-languagechange", { detail: { language: locale } }));
  }

  function text(template, values = {}) {
    const locale = current();
    const translatedTemplate = translation(locale, template) ?? template;
    return translatedTemplate.replace(/\{([A-Za-z0-9_]+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
  }

  function init() {
    const picker = document.getElementById("ui-language");
    if (picker) {
      picker.replaceChildren(new Option("System (automatic)", "system"), ...languages.map(([code, name]) => new Option(name, code)));
      picker.value = mode;
      picker.addEventListener("change", () => {
        mode = picker.value;
        localStorage.setItem("sixm.language", mode);
        apply();
      });
    }
    const observer = new MutationObserver((mutations) => {
      const locale = current();
      for (const mutation of mutations) {
        if (mutation.type === "characterData") scan(mutation.target, locale);
        else for (const node of mutation.addedNodes) scan(node, locale);
        if (mutation.type === "attributes") scan(mutation.target, locale);
      }
    });
    observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["title", "placeholder", "aria-label"] });
    window.addEventListener("languagechange", () => {
      if (mode === "system") apply();
    });
    apply();
  }

  function coverage() {
    const phrases = new Set([
      ...source,
      ...Object.values(extra).flatMap((messages) => Object.keys(messages || {})),
      ...Object.values(extended).flatMap((messages) => Object.keys(messages || {})),
      ...Object.values(live).flatMap((messages) => Object.keys(messages || {})),
      ...Object.values(codes).flatMap((messages) => Object.keys(messages || {})),
      ...Object.values(interfaceFixes).flatMap((messages) => Object.keys(messages || {})),
      ...Object.values(uiFixes).flatMap((messages) => Object.keys(messages || {})),
      ...Object.values(uiLabels).flatMap((messages) => Object.keys(messages || {})),
      ...Object.values(uiDynamic).flatMap((messages) => Object.keys(messages || {})),
    ]);
    const invariant = new Set(["SixM", "HUD", "F8", "F10", "Console", "Interface", "Installation", "Textures", "Port", "Server"]);
    return Object.fromEntries(languages.map(([locale]) => {
      const missing = [...phrases].filter((phrase) => {
        if (locale === "en" || invariant.has(phrase)) return false;
        const value = translation(locale, phrase);
        return value === undefined || value === phrase;
      });
      return [locale, { total: phrases.size, translated: phrases.size - missing.length, missing }];
    }));
  }

  window.sixmI18n = { init, apply, text, coverage, get language() { return current(); } };
  init();
})();
