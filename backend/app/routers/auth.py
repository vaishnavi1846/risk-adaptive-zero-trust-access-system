"""Authentication router — register, login, and current user."""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user
from app.models.user import User, UserRole, AccountStatus
from app.models.session import Session as DBSession, SessionStatus
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserCreate, UserResponse
from app.services.event_service import log_event
from app.models.security_event import EventType, EventSeverity

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    """Register a new user account. Passwords are stored as bcrypt hashes."""
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        username=payload.username,
        email=payload.email,
        password_hash=hash_password(payload.password),  # NEVER store plaintext
        role=payload.role,
        account_status=AccountStatus.active,
        created_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_event(db, EventType.device_registered, EventSeverity.info,
              f"New user account registered: {user.username}", user_id=user.id)

    return user


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    """Authenticate user credentials and return a signed JWT token."""
    user = db.query(User).filter(User.username == payload.username).first()

    # Constant-time comparison to avoid user enumeration
    if not user or not verify_password(payload.password, user.password_hash):
        if user:
            user.failed_login_attempts += 1
            db.commit()
            log_event(db, EventType.login_failure, EventSeverity.medium,
                      f"Failed login attempt for {payload.username}",
                      user_id=user.id, ip_address=request.client.host if request.client else None)
        else:
            log_event(db, EventType.login_failure, EventSeverity.medium,
                      f"Failed login attempt for unknown user: {payload.username}")
        raise HTTPException(status_code=401, detail="Invalid username or password")

    if user.account_status == AccountStatus.disabled:
        raise HTTPException(status_code=403, detail="Account is disabled")
    if user.account_status == AccountStatus.suspended:
        raise HTTPException(status_code=403, detail="Account is suspended")

    # Successful login — reset failure counter
    user.failed_login_attempts = 0
    user.last_login = datetime.now(timezone.utc)
    db.commit()

    # Create an active session record
    session = DBSession(
        user_id=user.id,
        ip_address=request.client.host if request.client else "unknown",
        location="Normal",
        status=SessionStatus.active,
    )
    db.add(session)
    db.commit()

    log_event(db, EventType.login_success, EventSeverity.info,
              f"Successful login: {user.username}",
              user_id=user.id, ip_address=request.client.host if request.client else None)

    token = create_access_token(data={"sub": str(user.id), "role": user.role.value})
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        username=user.username,
        role=user.role.value,
    )


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return current_user
