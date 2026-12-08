import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { UpdateRolDto } from './dto/update-rol.dto.js';
import { Rol } from './entities/rol.entity.js';

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  private manejarError(error: unknown): never {
    if (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string } | undefined)?.code === '23505'
    ) {
      throw new ConflictException('El nombre del rol ya está registrado');
    }
    throw error;
  }

  async create(createRolDto: CreateRolDto): Promise<Rol> {
    try {
      const rol = this.rolRepository.create(createRolDto);
      return await this.rolRepository.save(rol);
    } catch (error) {
      return this.manejarError(error);
    }
  }

  async findAll(): Promise<Rol[]> {
    return this.rolRepository.find({ order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Rol> {
    const rol = await this.rolRepository.findOneBy({ id_rol: id });
    if (!rol) {
      throw new NotFoundException(`Rol con id ${id} no encontrado`);
    }
    return rol;
  }

  async update(id: string, updateRolDto: UpdateRolDto): Promise<Rol> {
    const rol = await this.findOne(id);
    Object.assign(rol, updateRolDto);
    try {
      return await this.rolRepository.save(rol);
    } catch (error) {
      return this.manejarError(error);
    }
  }

  async remove(id: string): Promise<{ mensaje: string; id_rol: string }> {
    const rol = await this.findOne(id);
    await this.rolRepository.remove(rol);
    return { mensaje: 'Rol eliminado', id_rol: id };
  }
}
