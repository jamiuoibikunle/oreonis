package workers

import (
	"context"
	"log/slog"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func PruneDatabase(pool *pgxpool.Pool) {
	for {
		slog.Info("Pruning database")

		next := time.Now().Add(time.Duration(1) * time.Minute).Truncate(1 * time.Minute)

		pool.Exec(context.TODO(), "DELETE FROM email_logs WHERE created_at < NOW() - INTERVAL '24 hours'")

		pool.Exec(context.TODO(), "DELETE FROM otps WHERE created_at < NOW() - INTERVAL '15 minutes'")

		time.Sleep(time.Until(next))
	}
}
