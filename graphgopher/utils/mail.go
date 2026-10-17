package utils

import (
	"log/slog"
	"os"

	"github.com/wneessen/go-mail"
)

func SendEmail(from string, to string, subject string, body string) {
	message := mail.NewMsg()
	if err := message.From("no-reply@mail.oreonis.ng"); err != nil {
		slog.Error("Failed to set From address", "error", err.Error())
		return
	}
	if err := message.To(to); err != nil {
		slog.Error("Failed to set To address", "error", err.Error())
		return
	}
	message.Subject(subject)
	message.SetBodyString(mail.TypeTextPlain, body)
	client, err := mail.NewClient(os.Getenv("SMTP_HOST"), mail.WithSMTPAuth(mail.SMTPAuthAutoDiscover), mail.WithUsername(os.Getenv("SMTP_USER")), mail.WithPassword(os.Getenv("SMTP_PASSWORD")))
	if err != nil {
		slog.Error("Failed to create mail client", "error", err.Error())
		return
	}
	if err := client.DialAndSend(message); err != nil {
		slog.Error("Failed to send mail", "error", err.Error())
	}
}
