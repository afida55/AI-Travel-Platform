
import { useState } from "react";
import { API } from "../../services/api.js";
import { useFetch } from "../../hooks/useFetch.js";
import "./ManageUsers.css";

export default function ManageUsers() {
  const { data, error, reload } = useFetch(() => API.users());
  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const getInitial = (name) =>
    String(name || "U").trim().charAt(0).toUpperCase() || "U";

  const getRoleClass = (role) =>
    String(role || "USER").toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const updateRole = async (user, newRole) => {
    if (user.role === newRole) return;

    setUpdatingId(user.id);
    setActionError("");
    setSuccessMessage("");

    try {
      await API.setUserRole(user.id, newRole);
      setSuccessMessage(`${user.name}'s role updated to ${newRole}.`);
      await reload();
    } catch (err) {
      setActionError(err.message || "Unable to update user role.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (error) {
    return (
      <div className="manage-users-message manage-users-error">
        <h3>Unable to load users</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="manage-users-loading">
        <span className="manage-users-spinner" />
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <div className="manage-users-page">
      <div className="manage-users-heading">
        <div>
          <span className="manage-users-eyebrow">
            WANDERLY MANAGEMENT
          </span>
          <h1>Manage Users</h1>
          <p>View registered travelers and manage account roles.</p>
        </div>

        <div className="manage-users-total">
          <span className="manage-users-total-number">{data.length}</span>
          <span>Registered Users</span>
        </div>
      </div>

      {actionError && (
        <div className="manage-users-message manage-users-error">
          {actionError}
        </div>
      )}

      {successMessage && (
        <div className="manage-users-message">
          {successMessage}
        </div>
      )}

      <section className="manage-users-section">
        <div className="manage-users-section-heading">
          <div>
            <h2>Platform Members</h2>
            <p>Manage registered accounts and permissions.</p>
          </div>
          <span className="manage-users-count">
            {data.length} {data.length === 1 ? "member" : "members"}
          </span>
        </div>

        {data.length === 0 ? (
          <div className="manage-users-empty">
            <div className="manage-users-empty-icon">♙</div>
            <h3>No users yet</h3>
            <p>Registered accounts will appear here.</p>
          </div>
        ) : (
          <div className="manage-users-list">
            <div className="manage-users-list-header">
              <span>USER</span>
              <span>ACCOUNT ROLE</span>
            </div>

            {data.map((user, index) => {
              const role = user.role || "USER";
              const roleClass = getRoleClass(role);

              return (
                <div
                  className="manage-user-row"
                  key={user.id ?? index}
                >
                  <div className="manage-user-identity">
                    <div className="manage-user-avatar">
                      {getInitial(user.name)}
                    </div>

                    <div className="manage-user-information">
                      <strong>{user.name || "Unnamed user"}</strong>
                      <span>Platform member</span>
                    </div>
                  </div>

                  <div className="manage-user-role">
                    <span className={`manage-user-role-badge ${roleClass}`}>
                      <span className="manage-user-role-dot" />
                      {role}
                    </span>

                    <select
                      value={role}
                      disabled={updatingId === user.id}
                      onChange={(e) => updateRole(user, e.target.value)}
                      aria-label={`Change role for ${user.name}`}
                    >
                      <option value="USER">USER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>

                    {updatingId === user.id && (
                      <span>Saving...</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="manage-users-note">
        <span className="manage-users-note-icon">✦</span>
        <div>
          <h3>Account permissions</h3>
          <p>
            Administrators have access to the admin dashboard.
            Only authorized administrators can change account roles.
          </p>
        </div>
      </div>
    </div>
  );
}
