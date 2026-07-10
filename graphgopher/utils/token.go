package utils

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type AccessClaims struct {
	UserID string `json:"uid"`
	Role   string `json:"role"`
	jwt.RegisteredClaims
}

func IssueToken(id int, user string) (string, error) {
	now := time.Now()

	claims := AccessClaims{
		UserID: strconv.Itoa(id),
		Role:   "user",
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    "oreonis-api",
			Subject:   user,
			Audience:  jwt.ClaimStrings{"oreonis"},
			ExpiresAt: jwt.NewNumericDate(now.Add(30 * 24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(now),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	return token.SignedString([]byte(os.Getenv("JWT_SECRET_KEY")))
}

func ParseAndValidate(tokenString string) (*AccessClaims, error) {
	claims := &AccessClaims{}

	token, err := jwt.ParseWithClaims(
		tokenString,
		claims,
		func(t *jwt.Token) (any, error) {
			return []byte(os.Getenv("JWT_SECRET_KEY")), nil
		},
		jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
		jwt.WithIssuer("oreonis-api"),
		jwt.WithAudience("oreonis"),
	)
	if err != nil {
		switch {
		case errors.Is(err, jwt.ErrTokenExpired):
			return nil, fmt.Errorf("Token expired: %w", err)
		case errors.Is(err, jwt.ErrTokenSignatureInvalid):
			return nil, fmt.Errorf("Signature invalid: %w", err)
		default:
			return nil, fmt.Errorf("Token invalid: %w", err)
		}
	}

	if !token.Valid {
		return nil, fmt.Errorf("Token invalid")
	}

	return claims, nil
}
