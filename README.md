# System Monitor (Test Task)

Проект представляет собой простой аналог `htop` с веб-интерфейсом.
### Как это устроено:
*   **Backend (C++)**: Собирает данные напрямую из системы через файлы в `/proc` (`/proc/stat`, `/proc/meminfo`, `/proc/net/dev`). 
*   **Сетевая часть**: Использована библиотека **Mongoose**. Данные передаются через **WebSockets**.
*   **Frontend (React)**: Написан на TypeScript + Tailwind CSS. Для красоты использованы компоненты из **shadcn/ui**.

---

### Что нужно для сборки

Проверка осуществлялась на **Ubuntu 22.04**.

1.  **Для бэкенда**:
    ```bash
    sudo apt update
    sudo apt install build-essential cmake nlohmann-json3-dev libssl-dev
    ```
2.  **Для фронтенда**:
    *   Node.js (желательно v18+) и npm.

---

### Инструкция по запуску

#### 1. Запуск Backend
Нужно скомпилировать C++ код и запустить сервер:
```bash
cd backend
mkdir build && cd build
cmake ..
make
./sys_monitor_server
```
Сервер поднимется на порту `8080`.

#### 2. Запуск Frontend
В другом терминале нужно поднять среду для фронтенда:
```bash
cd frontend
npm install
npm run dev
```
После запуска в консоли появится ссылка (`http://localhost:5173`).
