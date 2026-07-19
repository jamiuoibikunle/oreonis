package workers

import (
	"context"
	"crawler/graphgopher/database"
	"log/slog"
	"time"

	chroma "github.com/amikos-tech/chroma-go/pkg/api/v2"
	"github.com/amikos-tech/chroma-go/pkg/embeddings/ort"
)

func Run(db *database.Database) {
	slog.Info("Starting worker", "worker", "embedding")

	for {
		next := time.Now().Add(time.Duration(24) * time.Hour).Truncate(24 * time.Hour)

		go func() {
			slog.Info("Running worker", "worker", "embedding", "next", next)

			client, err := chroma.NewPersistentClient(chroma.WithPersistentPath("../database/chroma"))
			if err != nil {
				slog.Error("Failed to create client", "error", err.Error())
			}

			ef, closeEf, err := ort.NewDefaultEmbeddingFunction()
			if err != nil {
				slog.Error("Failed to create embedding function", "error", err.Error())
				return
			}
			defer closeEf()

			collection, err := client.GetOrCreateCollection(context.TODO(), "jobs", chroma.WithEmbeddingFunctionCreate(ef))
			if err != nil {
				slog.Error("Failed to create collection", "error", err.Error())
				return
			}

			query := "SELECT title FROM job_postings"

			rows, err := db.Get().Query(query)
			if err != nil {
				slog.Error("Failed to get titles", "error", err.Error())
				return
			}
			defer rows.Close()

			docs := make(map[chroma.DocumentID]string)

			for rows.Next() {
				var title string
				if err := rows.Scan(&title); err != nil {
					slog.Error("Failed to scan row", "error", err.Error())
					continue
				}

				if _, ok := docs[chroma.DocumentID(title)]; ok {
					continue
				}

				docs[chroma.DocumentID(title)] = title
			}

			var ids []chroma.DocumentID
			var titles []string

			for id, title := range docs {
				ids = append(ids, id)
				titles = append(titles, title)
			}

			index := 0
			for index < len(ids) {

				end := index + 5

				if end > len(ids) {
					end = len(ids)
				}

				err = collection.Upsert(context.TODO(), chroma.WithIDs(ids[index:end]...), chroma.WithTexts(titles[index:end]...))
				if err != nil {
					slog.Error("Failed to upsert embeddings", "error", err.Error())
				}

				index = end
			}

		}()

		time.Sleep(time.Until(next))
	}
}
