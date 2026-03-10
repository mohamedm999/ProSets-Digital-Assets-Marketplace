import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { User } from '../entities/user.entity'

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<User[]> {
    return this.prisma.user.findMany()
  }

  async findOne(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    })
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    })
  }

  async create(userData: Partial<User>): Promise<User> {
    return this.prisma.user.create({
      data: {
        email: userData.email,
        name: userData.name,
        role: userData.role || 'USER',
      },
    })
  }

  async update(id: string, userData: Partial<User>): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: userData,
    })
  }

  async remove(id: string): Promise<User> {
    return this.prisma.user.delete({
      where: { id },
    })
  }
}
