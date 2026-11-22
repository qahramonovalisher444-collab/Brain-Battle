# BrainBattle backend

`requirements.txt` Django va Django REST Framework paketlarini o‘rnatadi.

```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_tests
python manage.py createsuperuser
python manage.py runserver
```

Admin: `/admin/`
API: `/api/tests/`, `/api/tests/?grade=7&subject=matematika`, `/api/schools/`, `/api/attempts/`

Render uchun `render.yaml`, `Procfile` va `runtime.txt` tayyor. Bu kompyuterda Git/Python o‘rnatilmagani sababli deployni shu sessiyada bajarib bo‘lmaydi; fayllar GitHub’ga yuklanib Render’da `New Blueprint` orqali ishga tushiriladi.
