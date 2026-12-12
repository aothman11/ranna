import Board from "./Board";
export default async function Page({ params }: { params: Promise<{ cafe: string }> }) {
  return <Board slug={(await params).cafe} />;
}
