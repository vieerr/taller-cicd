import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

// Firmas de los métodos del repositorio TypeORM que usa PersonaService.
type RepoMock = {
  create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
  save: jest.Mock<(persona: Persona) => Promise<Persona>>;
  find: jest.Mock<(opciones?: unknown) => Promise<Persona[]>>;
  findOneBy: jest.Mock<(where: { id_persona: string }) => Promise<Persona | null>>;
  remove: jest.Mock<(persona: Persona) => Promise<Persona>>;
};

const personaEjemplo: Persona = {
  id_persona: '550e8400-e29b-41d4-a716-446655440000',
  nombres: 'Olivier Flavio',
  apellidos: 'Paspuel Castillo',
  identificacion: '1234567890',
  correo: 'olivier.paspuel@example.com',
  telefono: '0991234567',
  estado: true,
};

const crearErrorDuplicado = (): QueryFailedError =>
  new QueryFailedError(
    'INSERT INTO persona ...',
    [],
    Object.assign(new Error('dup'), { code: '23505' }),
  );

describe('PersonaService', () => {
  let service: PersonaService;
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
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01 create: registro correcto', async () => {
    // Arrange
    const dto: CreatePersonaDto = {
      nombres: personaEjemplo.nombres,
      apellidos: personaEjemplo.apellidos,
      identificacion: personaEjemplo.identificacion,
      correo: personaEjemplo.correo,
      telefono: personaEjemplo.telefono ?? undefined,
    };
    const entidad = { ...personaEjemplo };
    repo.create.mockReturnValue(entidad);
    repo.save.mockResolvedValue(entidad);

    // Act
    const resultado = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(entidad);
    expect(resultado).toEqual(personaEjemplo);
  });

  it('C02 create: identificación duplicada', async () => {
    // Arrange
    const dto: CreatePersonaDto = {
      nombres: personaEjemplo.nombres,
      apellidos: personaEjemplo.apellidos,
      identificacion: personaEjemplo.identificacion,
      correo: personaEjemplo.correo,
    };
    repo.create.mockReturnValue({ ...personaEjemplo });
    repo.save.mockRejectedValue(crearErrorDuplicado());

    // Act
    const accion = service.create(dto);

    // Assert
    await expect(accion).rejects.toThrow(ConflictException);
  });

  it('C03 create: error inesperado de BD', async () => {
    // Arrange
    const dto: CreatePersonaDto = {
      nombres: personaEjemplo.nombres,
      apellidos: personaEjemplo.apellidos,
      identificacion: personaEjemplo.identificacion,
      correo: personaEjemplo.correo,
    };
    const errorBd = new Error('conexión perdida');
    repo.create.mockReturnValue({ ...personaEjemplo });
    repo.save.mockRejectedValue(errorBd);

    // Act
    const accion = service.create(dto);

    // Assert
    await expect(accion).rejects.toThrow(errorBd);
    await expect(accion).rejects.not.toBeInstanceOf(ConflictException);
  });

  it('C04 findAll: retorna lista', async () => {
    // Arrange
    const lista = [{ ...personaEjemplo }];
    repo.find.mockResolvedValue(lista);

    // Act
    const resultado = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledWith({ order: { nombres: 'ASC' } });
    expect(resultado).toEqual(lista);
  });

  it('C05 findOne: UUID existente', async () => {
    // Arrange
    const id = personaEjemplo.id_persona;
    repo.findOneBy.mockResolvedValue({ ...personaEjemplo });

    // Act
    const resultado = await service.findOne(id);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
    expect(resultado).toEqual(personaEjemplo);
  });

  it('C06 findOne: UUID inexistente', async () => {
    // Arrange
    const id = '00000000-0000-4000-8000-000000000000';
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.findOne(id);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
  });

  it('C07 update: actualización correcta', async () => {
    // Arrange
    const id = personaEjemplo.id_persona;
    const dto: UpdatePersonaDto = { telefono: '0987654321' };
    repo.findOneBy.mockResolvedValue({ ...personaEjemplo });
    repo.save.mockImplementation((persona) => Promise.resolve(persona));

    // Act
    const resultado = await service.update(id, dto);

    // Assert
    const esperado = { ...personaEjemplo, telefono: '0987654321' };
    expect(repo.save).toHaveBeenCalledWith(esperado);
    expect(resultado.telefono).toBe('0987654321');
    expect(resultado).toEqual(esperado);
  });

  it('C08 update: UUID inexistente', async () => {
    // Arrange
    const id = '00000000-0000-4000-8000-000000000000';
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.update(id, { telefono: '0987654321' });

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09 remove: eliminación correcta', async () => {
    // Arrange
    const id = personaEjemplo.id_persona;
    const entidad = { ...personaEjemplo };
    repo.findOneBy.mockResolvedValue(entidad);
    repo.remove.mockResolvedValue(entidad);

    // Act
    const resultado = await service.remove(id);

    // Assert
    expect(repo.remove).toHaveBeenCalledWith(entidad);
    expect(resultado).toEqual({ mensaje: 'Persona eliminada', id_persona: id });
  });

  it('C10 remove: UUID inexistente', async () => {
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
