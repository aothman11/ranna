import Tracker from "./Tracker";
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <Tracker token={(await params).token} />;
}
