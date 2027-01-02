package workers

import (
	"context"
	"crawler/graphgopher/database"
	"fmt"
	"log/slog"
	"os"
	"slices"
	"time"

	chroma "github.com/amikos-tech/chroma-go/pkg/api/v2"
	"github.com/amikos-tech/chroma-go/pkg/embeddings"
	"github.com/amikos-tech/chroma-go/pkg/embeddings/openai"
)

func upsertChroma(db *database.Database, collection chroma.Collection) {
	query := "SELECT url, title, description FROM job_postings WHERE valid_through >= CURRENT_TIMESTAMP"

	rows, err := db.Get().Query(query)
	if err != nil {
		slog.Error("Failed to get titles", "error", err.Error())
		return
	}
	defer rows.Close()

	docs := make(map[chroma.DocumentID]string)

	for rows.Next() {
		var url, title, description string
		if err := rows.Scan(&url, &title, &description); err != nil {
			slog.Error("Failed to scan row", "error", err.Error())
			continue
		}

		if _, ok := docs[chroma.DocumentID(url)]; ok {
			continue
		}

		document := fmt.Sprintf("%s - %s", title, description)
		docs[chroma.DocumentID(url)] = document[0:min(len(document), 100)]
	}

	var ids []chroma.DocumentID
	var titles []string

	for id, title := range docs {
		ids = append(ids, id)
		titles = append(titles, title)
	}

	index := 0
	for index < len(ids) {
		end := index + 10

		if end > len(ids) {
			end = len(ids)
		}

		err = collection.Upsert(context.TODO(), chroma.WithIDs(ids[index:end]...), chroma.WithTexts(titles[index:end]...))
		if err != nil {
			slog.Error("Failed to upsert embeddings", "error", err.Error())
		}

		index = end
	}

	slog.Info("Successfully upserted chroma", "count", len(docs))
}

func pruneChroma(db *database.Database, collection chroma.Collection) {
	query := "SELECT url FROM job_postings WHERE valid_through < CURRENT_TIMESTAMP"

	rows, err := db.Get().Query(query)
	if err != nil {
		slog.Error("Failed to get ids", "error", err.Error())
		return
	}
	defer rows.Close()

	ids := make([]chroma.DocumentID, 0)

	for rows.Next() {
		var id string

		if err := rows.Scan(&id); err != nil {
			slog.Error("Failed to scan row", "error", err.Error())
			continue
		}

		ids = append(ids, chroma.DocumentID(id))
	}

	slices.Sort(ids)
	ids = slices.Compact(ids)

	if len(ids) == 0 {
		return
	}

	limit := 500
	for i := 0; i < len(ids); i += limit {
		end := i + limit
		if end >= len(ids) {
			end = len(ids)
		}

		if err := collection.Delete(context.TODO(), chroma.WithIDs(ids[i:end]...)); err != nil {
			slog.Error("Failed to prune chroma", "error", err.Error())
			continue
		}
	}

	slog.Info("Successfully pruned chroma", "count", len(ids))
}

func Run(db *database.Database) {
	slog.Info("Starting worker", "worker", "embedding")

	chromaUrl := os.Getenv("CHROMA_DATABASE_URL")
	if chromaUrl == "" {
		chromaUrl = "/database/chroma"
	}

	client, err := chroma.NewPersistentClient(chroma.WithPersistentPath(chromaUrl))
	if err != nil {
		slog.Error("Failed to create client", "error", err.Error())
	}

	embeddingURL := os.Getenv("EMBEDDING_URL")
	if embeddingURL == "" {
		embeddingURL = "http://embedding:8081"
	}

	ef, err := openai.NewOpenAIEmbeddingFunction("dummy", openai.WithBaseURL(embeddingURL+"/v1"), openai.WithInsecure())
	if err != nil {
		slog.Error("Failed to create embedding function", "error", err.Error())
		return
	}

	collection, err := client.GetOrCreateCollection(context.TODO(), "jobs", chroma.WithHNSWSpaceCreate(embeddings.COSINE), chroma.WithEmbeddingFunctionCreate(ef))
	if err != nil {
		slog.Error("Failed to create collection", "error", err.Error())
		return
	}

	for {
		next := time.Now().Add(time.Duration(1) * time.Hour).Truncate(1 * time.Hour)

		go func() {
			slog.Info("Running worker", "worker", "embedding", "next", next)

			pruneChroma(db, collection)
			upsertChroma(db, collection)
		}()

		time.Sleep(time.Until(next))
	}
}
