import { ConfigService } from '@nestjs/config';
import { DataSourceOptions } from 'typeorm';
import * as path from 'path';

export function buildTypeOrmOptions(
  configService: ConfigService,
): DataSourceOptions {
  const isDev = configService.get<string>('NODE_ENV') === 'development';

  return {
    type: 'postgres',
    host: configService.get<string>('DATABASE_HOST', 'localhost'),
    port: Number(configService.get<string>('DATABASE_PORT', '5432')),
    username: configService.get<string>('DATABASE_USERNAME', 'postgres'),
    password: String(configService.get<string>('DATABASE_PASSWORD') ?? ''),
    database: configService.get<string>('DATABASE_NAME', 'event_platform'),
    entities: [path.join(__dirname, '..', '**', '*.entity{.ts,.js}')],
    migrations: [path.join(__dirname, 'migrations', '*{.ts,.js}')],
    synchronize: false,
    logging: isDev ? ['error', 'warn'] : ['error'],
  };
}
