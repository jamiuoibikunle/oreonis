package utils

import (
	"crypto/rand"
	"math/big"
)

func GenerateOTP(length int) string {
	var otp string

	for i := 0; i < length; i++ {
		num, _ := rand.Int(rand.Reader, big.NewInt(10))
		otp += num.String()
	}

	return otp
}
