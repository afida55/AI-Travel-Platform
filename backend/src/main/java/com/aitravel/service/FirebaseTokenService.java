
package com.aitravel.service;

import com.aitravel.exception.ApiException;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

@Service
public class FirebaseTokenService {

    private final ObjectProvider<FirebaseAuth> firebaseAuthProvider;

    public FirebaseTokenService(
            ObjectProvider<FirebaseAuth> firebaseAuthProvider
    ) {
        this.firebaseAuthProvider = firebaseAuthProvider;
    }

    public FirebaseToken verify(String idToken) {

        FirebaseAuth firebaseAuth = firebaseAuthProvider.getIfAvailable();

        if (firebaseAuth == null) {
            throw new ApiException(
                    503,
                    "Google sign-in is currently unavailable."
            );
        }

        try {
            FirebaseToken token = firebaseAuth.verifyIdToken(idToken);

            Object emailVerified = token.getClaims().get("email_verified");

            if (!Boolean.TRUE.equals(emailVerified)) {
                throw new ApiException(
                        401,
                        "Please verify your Google email before signing in."
                );
            }

            return token;

        } catch (FirebaseAuthException e) {
            throw new ApiException(
                    401,
                    "Invalid or expired Google sign-in token."
            );
        }
    }
}
