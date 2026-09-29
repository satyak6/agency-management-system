const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();

setGlobalOptions({
  maxInstances: 10,
});

const db = getFirestore();

/**
 * Check that the caller is an active ADMIN.
 */
async function requireAdmin(request) {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "You must be signed in."
    );
  }

  const callerRef = db.doc(`users/${request.auth.uid}`);
  const callerSnap = await callerRef.get();

  if (!callerSnap.exists) {
    throw new HttpsError(
      "permission-denied",
      "Your account does not have access."
    );
  }

  const caller = callerSnap.data();

  if (
    caller.role !== "ADMIN" ||
    caller.active !== true
  ) {
    throw new HttpsError(
      "permission-denied",
      "Only active admins can manage users."
    );
  }

  return caller;
}


/**
 * ADMIN:
 * Create a pending invitation.
 */
exports.createUserInvitation = onCall(async (request) => {
  await requireAdmin(request);

  const {
    email,
    name,
    role,
  } = request.data || {};

  if (!email || !name || !role) {
    throw new HttpsError(
      "invalid-argument",
      "Email, name and role are required."
    );
  }

  if (!["ADMIN", "EDITOR"].includes(role)) {
    throw new HttpsError(
      "invalid-argument",
      "Role must be ADMIN or EDITOR."
    );
  }

  const normalizedEmail =
    email.trim().toLowerCase();

  const normalizedName =
    name.trim();

  /*
   * Use the normalized email as the document ID.
   *
   * Example:
   * editor@gmail.com
   *
   * becomes:
   * editor@gmail.com
   */
  const inviteRef = db.doc(
    `pendingUserInvites/${normalizedEmail}`
  );

  await inviteRef.set({
    email: normalizedEmail,
    name: normalizedName,
    role,
    active: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    success: true,
    email: normalizedEmail,
    name: normalizedName,
    role,
  };
});


/**
 * Called after Google authentication.
 *
 * If the Google account has a pending invitation,
 * create its users/{uid} profile.
 */
exports.claimUserInvitation = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "You must be signed in."
    );
  }

  const uid = request.auth.uid;

  const email =
    request.auth.token.email
      ?.trim()
      .toLowerCase();

  if (!email) {
    throw new HttpsError(
      "failed-precondition",
      "Your Google account does not have an email address."
    );
  }

  const userRef = db.doc(`users/${uid}`);
  const existingUser = await userRef.get();

  /*
   * Existing authorized user.
   */
  if (existingUser.exists) {
    const data = existingUser.data();

    return {
      success: true,
      created: false,
      profile: {
        id: uid,
        ...data,
      },
    };
  }

  /*
   * Find invitation using Google email.
   */
  const inviteRef = db.doc(
    `pendingUserInvites/${email}`
  );

  const inviteSnap = await inviteRef.get();

  if (!inviteSnap.exists) {
    throw new HttpsError(
      "permission-denied",
      "Your Google account has not been invited to this application."
    );
  }

  const invite = inviteSnap.data();

  if (invite.active !== true) {
    throw new HttpsError(
      "permission-denied",
      "This invitation is no longer active."
    );
  }

  /*
   * Create the real user profile using
   * the Firebase UID created by Google authentication.
   */
  const profile = {
    email,
    name:
      invite.name ||
      request.auth.token.name ||
      "",
    role: invite.role,
    active: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await userRef.set(profile);

  /*
   * Mark the invitation as claimed instead of
   * immediately deleting it.
   */
  await inviteRef.update({
    active: false,
    claimedBy: uid,
    claimedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    success: true,
    created: true,
    profile: {
      id: uid,
      ...profile,
    },
  };
});


/**
 * ADMIN:
 * Change role and/or active status.
 */
exports.updateUserAccess = onCall(async (request) => {
  await requireAdmin(request);

  const {
    uid,
    role,
    active,
  } = request.data || {};

  if (!uid) {
    throw new HttpsError(
      "invalid-argument",
      "User UID is required."
    );
  }

  if (
    role !== undefined &&
    !["ADMIN", "EDITOR"].includes(role)
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Role must be ADMIN or EDITOR."
    );
  }

  if (
    active !== undefined &&
    typeof active !== "boolean"
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Active must be true or false."
    );
  }

  const userRef = db.doc(`users/${uid}`);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError(
      "not-found",
      "User profile was not found."
    );
  }

  const existingUser = userSnap.data();

  /*
   * Never allow the last active ADMIN
   * to be demoted or deactivated.
   */
  const removingAdminAccess =
    existingUser.role === "ADMIN" &&
    (
      role === "EDITOR" ||
      active === false
    );

  if (removingAdminAccess) {
    const adminsSnap = await db
      .collection("users")
      .where("role", "==", "ADMIN")
      .where("active", "==", true)
      .get();

    if (adminsSnap.size <= 1) {
      throw new HttpsError(
        "failed-precondition",
        "At least one active ADMIN must remain."
      );
    }
  }

  const updates = {
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (role !== undefined) {
    updates.role = role;
  }

  if (active !== undefined) {
    updates.active = active;
  }

  await userRef.update(updates);

  return {
    success: true,
    uid,
    role: role ?? existingUser.role,
    active: active ?? existingUser.active,
  };
});


/**
 * ADMIN:
 * Get users for the Team page.
 */
exports.listUsers = onCall(async (request) => {
  await requireAdmin(request);

  const usersSnap =
    await db.collection("users").get();

  const users = usersSnap.docs.map((doc) => {
    const data = doc.data();

    return {
      uid: doc.id,
      name: data.name || "",
      email: data.email || "",
      role: data.role || "",
      active: data.active === true,
    };
  });

  return {
    users,
  };
});
