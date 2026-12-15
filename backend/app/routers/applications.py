from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Application, Status, User
from ..schemas import (
    ApplicationCreate,
    ApplicationOut,
    ApplicationPage,
    ApplicationUpdate,
    Stats,
)
from ..security import current_user

router = APIRouter(prefix="/api/applications", tags=["applications"])


def _get_owned(app_id: int, user: User, db: Session) -> Application:
    app = db.get(Application, app_id)
    # 404 (not 403) so other users' IDs are not revealed
    if app is None or app.owner_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found")
    return app


@router.get("", response_model=ApplicationPage)
def list_applications(
    status_: Status | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    query = select(Application).where(Application.owner_id == user.id)
    if status_:
        query = query.where(Application.status == status_)
    if q:
        like = f"%{q}%"
        query = query.where(or_(Application.company.ilike(like), Application.role.ilike(like)))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    items = db.scalars(
        query.order_by(Application.updated_at.desc(), Application.id.desc())
        .offset((page - 1) * size)
        .limit(size)
    ).all()
    return ApplicationPage(items=items, total=total, page=page, size=size)


@router.post("", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def create_application(
    body: ApplicationCreate, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    app = Application(**body.model_dump(), owner_id=user.id)
    db.add(app)
    db.commit()
    db.refresh(app)
    return app


@router.get("/stats", response_model=Stats)
def stats(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.execute(
        select(Application.status, func.count())
        .where(Application.owner_id == user.id)
        .group_by(Application.status)
    ).all()
    by_status = {s.value: 0 for s in Status}
    for st, n in rows:
        by_status[st.value] = n
    sent = sum(by_status[s] for s in ("applied", "interview", "offer", "rejected"))
    answered = sum(by_status[s] for s in ("interview", "offer", "rejected"))
    return Stats(
        total=sum(by_status.values()),
        by_status=by_status,
        response_rate=round(answered / sent, 3) if sent else 0.0,
    )


@router.get("/{app_id}", response_model=ApplicationOut)
def get_application(app_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _get_owned(app_id, user, db)


@router.patch("/{app_id}", response_model=ApplicationOut)
def update_application(
    app_id: int,
    body: ApplicationUpdate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    app = _get_owned(app_id, user, db)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(app, field, value)
    db.commit()
    db.refresh(app)
    return app


@router.delete("/{app_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(app_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_get_owned(app_id, user, db))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
