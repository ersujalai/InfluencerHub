from django.db import migrations

def create_roles(apps, schema_editor):
    Role = apps.get_model('authentication', 'Role')
    
    roles = [
        ('ADMIN', 'Admin user with platform-wide control'),
        ('BUSINESS', 'Business user looking for creators to collaborate with'),
        ('CREATOR', 'Creator user showcasing portfolio and accepting campaigns'),
    ]
    
    for name, desc in roles:
        Role.objects.get_or_create(name=name, defaults={'description': desc})

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(create_roles),
    ]
