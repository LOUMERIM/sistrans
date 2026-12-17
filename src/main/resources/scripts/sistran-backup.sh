#!/bin/bash
# ============================================================
#  SisTran — Script de Backup Automático do PostgreSQL
#  Roda via cron no primeiro dia de cada mês às 02:00
#
#  Instalação do cron:
#    crontab -e
#    0 2 1 * * /caminho/para/sistran-backup.sh
# ============================================================

# Configurações — ajuste conforme seu ambiente
DB_HOST="localhost"
DB_PORT="5432"
DB_NAME="transporte_db"
DB_USER="postgres"
DB_PASSWORD="12345"

# Diretório de backup — ajuste conforme necessário
BACKUP_DIR="/caminho/para/backups"
DATE=$(date +"%Y-%m-%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/backup_$DATE.sql"

# Cria diretório se não existir
mkdir -p "$BACKUP_DIR"

# Log
echo "[$(date)] Iniciando backup do banco $DB_NAME..."

# Exporta senha para pg_dump
export PGPASSWORD="$DB_PASSWORD"

# Executa pg_dump
pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -F p -f "$BACKUP_FILE" "$DB_NAME"

# Verifica se deu certo
if [ $? -eq 0 ]; then
    echo "[$(date)] Backup concluído: $BACKUP_FILE"
    
    # Compacta com gzip para economizar espaço
    gzip "$BACKUP_FILE"
    echo "[$(date)] Backup compactado: ${BACKUP_FILE}.gz"
    
    # Remove backups com mais de 90 dias (3 meses)
    find "$BACKUP_DIR" -name "backup_*.sql.gz" -mtime +90 -delete
    echo "[$(date)] Backups antigos (>90 dias) removidos"
else
    echo "[$(date)] ERRO: Falha no backup!"
    exit 1
fi

echo "[$(date)] Processo de backup finalizado"
