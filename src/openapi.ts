import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Hearth CMS API')
    .setDescription(
      'Typed content entries. Public reads return published entries only. Roles are admin, content_manager, and user.',
    )
    .setVersion('1.0.0')
    .addServer('http://localhost:3000')
    .addBearerAuth()
    .build();

  return SwaggerModule.createDocument(app, config);
}
