import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { Rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

// Firmas de los métodos del repositorio TypeORM que usa RolService.
type RepoMock = {
  create: jest.Mock<(dto: CreateRolDto) => Rol>;
  save: jest.Mock<(rol: Rol) => Promise<Rol>>;
  find: jest.Mock<(opciones?: unknown) => Promise<Rol[]>>;
  findOneBy: jest.Mock<(where: { id_rol: string }) => Promise<Rol | null>>;
  remove: jest.Mock<(rol: Rol) => Promise<Rol>>;
};

const rolEjemplo: Rol = {
  id_rol: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  nombre: 'ADMINISTRADOR',
  descripcion: 'Acceso total al sistema',
  estado: true,
};

const crearErrorDuplicado = (): QueryFailedError =>
  new QueryFailedError(
    'INSERT INTO rol ...',
    [],
    Object.assign(new Error('dup'), { code: '23505' }),
  );

describe('RolService', () => {
  let service: RolService;
  let repo: RepoMock;

  beforeEach(async () => {
    repo = {
      create: jest.fn<RepoMock['create']>(),
      save: jest.fn<RepoMock['save']>(),
      find: jest.fn<RepoMock['find']>(),
      findOneBy: jest.fn<RepoMock['findOneBy']>(),
      remove: jest.fn<RepoMock['remove']>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('R01 create: registro correcto', async () => {
    // Arrange
    const dto: CreateRolDto = {
      nombre: rolEjemplo.nombre,
      descripcion: rolEjemplo.descripcion ?? undefined,
    };
    const entidad = { ...rolEjemplo };
    repo.create.mockReturnValue(entidad);
    repo.save.mockResolvedValue(entidad);

    // Act
    const resultado = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(entidad);
    expect(resultado).toEqual(rolEjemplo);
  });

  it('R02 create: nombre duplicado', async () => {
    // Arrange
    const dto: CreateRolDto = { nombre: rolEjemplo.nombre };
    repo.create.mockReturnValue({ ...rolEjemplo });
    repo.save.mockRejectedValue(crearErrorDuplicado());

    // Act
    const accion = service.create(dto);

    // Assert
    await expect(accion).rejects.toThrow(ConflictException);
  });

  it('R03 create: error inesperado de BD', async () => {
    // Arrange
    const dto: CreateRolDto = { nombre: rolEjemplo.nombre };
    const errorBd = new Error('conexión perdida');
    repo.create.mockReturnValue({ ...rolEjemplo });
    repo.save.mockRejectedValue(errorBd);

    // Act
    const accion = service.create(dto);

    // Assert
    await expect(accion).rejects.toThrow(errorBd);
    await expect(accion).rejects.not.toBeInstanceOf(ConflictException);
  });

  it('R04 findAll: retorna lista', async () => {
    // Arrange
    const lista = [{ ...rolEjemplo }];
    repo.find.mockResolvedValue(lista);

    // Act
    const resultado = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledWith({ order: { nombre: 'ASC' } });
    expect(resultado).toEqual(lista);
  });

  it('R05 findOne: UUID existente', async () => {
    // Arrange
    const id = rolEjemplo.id_rol;
    repo.findOneBy.mockResolvedValue({ ...rolEjemplo });

    // Act
    const resultado = await service.findOne(id);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
    expect(resultado).toEqual(rolEjemplo);
  });

  it('R06 findOne: UUID inexistente', async () => {
    // Arrange
    const id = '00000000-0000-4000-8000-000000000000';
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.findOne(id);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
  });

  it('R07 update: actualización correcta', async () => {
    // Arrange
    const id = rolEjemplo.id_rol;
    const dto = { descripcion: 'Acceso parcial' };
    repo.findOneBy.mockResolvedValue({ ...rolEjemplo });
    repo.save.mockImplementation((rol) => Promise.resolve(rol));

    // Act
    const resultado = await service.update(id, dto);

    // Assert
    const esperado = { ...rolEjemplo, descripcion: 'Acceso parcial' };
    expect(repo.save).toHaveBeenCalledWith(esperado);
    expect(resultado.descripcion).toBe('Acceso parcial');
    expect(resultado).toEqual(esperado);
  });

  it('R08 update: UUID inexistente', async () => {
    // Arrange
    const id = '00000000-0000-4000-8000-000000000000';
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.update(id, { descripcion: 'Acceso parcial' });

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('R09 remove: eliminación correcta', async () => {
    // Arrange
    const id = rolEjemplo.id_rol;
    const entidad = { ...rolEjemplo };
    repo.findOneBy.mockResolvedValue(entidad);
    repo.remove.mockResolvedValue(entidad);

    // Act
    const resultado = await service.remove(id);

    // Assert
    expect(repo.remove).toHaveBeenCalledWith(entidad);
    expect(resultado).toEqual({ mensaje: 'Rol eliminado', id_rol: id });
  });

  it('R10 remove: UUID inexistente', async () => {
    // Arrange
    const id = '00000000-0000-4000-8000-000000000000';
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.remove(id);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
