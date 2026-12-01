import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { Persona } from './entities/persona.entity.js';

@Injectable()
export class PersonaService {
  constructor(
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) {}

  private manejarError(error: unknown): never {
    if (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string } | undefined)?.code === '23505'
    ) {
      throw new ConflictException('La identificación ya está registrada');
    }
    throw error;
  }

  async create(createPersonaDto: CreatePersonaDto): Promise<Persona> {
    try {
      const persona = this.personaRepository.create(createPersonaDto);
      return await this.personaRepository.save(persona);
    } catch (error) {
      return this.manejarError(error);
    }
  }

  async findAll(): Promise<Persona[]> {
    return this.personaRepository.find({ order: { nombres: 'ASC' } });
  }

  async findOne(id: string): Promise<Persona> {
    const persona = await this.personaRepository.findOne({
      where: { id_persona: id },
    });
    if (!persona) {
      throw new NotFoundException(`Persona con id ${id} no encontrada`);
    }
    return persona;
  }

  async update(id: string, updatePersonaDto: UpdatePersonaDto): Promise<Persona> {
    const persona = await this.findOne(id);
    this.personaRepository.merge(persona, updatePersonaDto);
    try {
      return await this.personaRepository.save(persona);
    } catch (error) {
      return this.manejarError(error);
    }
  }

  async remove(id: string): Promise<{ mensaje: string; id_persona: string }> {
    const persona = await this.findOne(id);
    await this.personaRepository.remove(persona);
    return { mensaje: 'Persona eliminada', id_persona: id };
  }
}
