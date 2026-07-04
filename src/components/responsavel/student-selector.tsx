import Link from "next/link"
import type { ResponsibleWithStudents } from "@/lib/responsavel"

/**
 * Seletor de aluno para responsáveis com mais de um filho matriculado.
 * Renderiza nada quando há apenas um aluno.
 */
export function StudentSelector({
  responsible,
  selectedId,
  basePath,
}: {
  responsible: ResponsibleWithStudents
  selectedId: string
  basePath: string
}) {
  if (responsible.students.length <= 1) return null

  return (
    <div className="flex flex-wrap gap-2">
      {responsible.students.map(({ student }) => (
        <Link
          key={student.id}
          href={`${basePath}?studentId=${student.id}`}
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            student.id === selectedId
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          {student.name}
        </Link>
      ))}
    </div>
  )
}
